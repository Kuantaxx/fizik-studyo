// Read-only Three.js scene diagnostics. No Unity colliders or dynamics are emulated.
// From the running app: await (await import('./tests/physics_queries.mjs')).auditPhysics()
import { LabViewport3D } from '../src/core/engine3d.js';
import { checkFrame } from './catalogue_parity.mjs';
import { LabCanvas2D } from '../src/core/canvas2d.js';
import { exhibitStyle } from '../src/core/exhibit_style.js';
import { CONST } from '../src/core/math.js';
import { buildPhysicsSolution } from '../src/core/formula_and_sweep.js';

const finite = v => [v.x, v.y, v.z].every(Number.isFinite);
const rounded = n => Number(n.toFixed(6));
const visible = obj => {
  for (let p=obj; p; p=p.parent) if (!p.visible) return false;
  return true;
};

function snapshot(vp, state, row, fine=false) {
  const T = vp.THREE;
  const camera = vp.camera;
  vp.simRoot.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const meshes = [], ray = new T.Raycaster();
  const view = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  vp.simRoot.traverseVisible(o => {
    if (!o.isMesh || o.userData.isBench || !o.layers.test(camera.layers)) return;
    const materials = [o.material].flat();
    if (!materials.some(m=>m?.visible && m.opacity > .05)) return;
    if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error('Invalid world transform');
    if (view.intersectsObject(o)) meshes.push(o);
  });
  ray.layers.mask = camera.layers.mask;
  // Narrow tracks in portrait views can sit entirely between coarse rays.
  const grid = fine ? Array.from({length:31},(_,i)=>(i-15)/16) : [-.72,-.48,-.24,0,.24,.48,.72];
  let hits = 0, surfaces = 0;
  const extent = new T.Vector3(.002, .002, .002);
  for (const y of grid) for (const x of grid) {
    ray.setFromCamera({x,y},camera);
    const all = ray.intersectObjects(meshes,false);
    row.rays++;
    if (!all.length) continue;
    hits++;
    let previous = -Infinity;
    for (const hit of all) {
      if (!finite(hit.point) || !Number.isFinite(hit.distance) || hit.distance < previous ||
          Math.abs(hit.point.distanceTo(camera.position)-hit.distance)>1e-4)
        throw Error('Invalid ray intersection');
      previous = hit.distance;
    }
    const hit = all[0], o = hit.object;
    // Test the first hit against the actual world-space face. A bounding box
    // alone would also count empty corners and gaps between components.
    if (!hit.face || o.isInstancedMesh || o.isSkinnedMesh) continue;
    const p = i=>o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld);
    const tri = new T.Triangle(p(hit.face.a),p(hit.face.b),p(hit.face.c));
    const box = new T.Box3().setFromCenterAndSize(hit.point,extent);
    const probe = new T.Sphere(hit.point,.001);
    if (!box.intersectsTriangle(tri) || !probe.containsPoint(tri.closestPointToPoint(probe.center,new T.Vector3())))
      throw Error('First surface missing from volume query');
    surfaces++;
  }
  row.hits += hits;
  row.surfaces += surfaces;
  if (!surfaces && !fine) return snapshot(vp,state,row,true);
  if (!surfaces) row.noSurface.push({t:rounded(state.t),width:vp.renderer.domElement.clientWidth});

  // Each enabled knob has to be reachable by at least one camera ray.
  // This is a sampling diagnostic, not a proof of complete occlusion.
  const active = vp._dragHandles.filter(h=>visible(h.mesh) && (!h.enabled || h.enabled()));
  const roots = active.map(h=>h.mesh);
  for (const h of active) {
    const b = new T.Box3().setFromObject(h.mesh);
    if (b.isEmpty()) continue;
    row.handles++;
    const center = b.getCenter(new T.Vector3());
    const size = b.getSize(new T.Vector3());
    if (!view.intersectsBox(b)) {
      row.flags.push({id:h.id,reason:'outside',t:rounded(state.t)});
      continue;
    }
    const bounds=new T.Box2();
    for (const dx of [-.5,.5]) for (const dy of [-.5,.5]) for (const dz of [-.5,.5]) {
      const ndc = center.clone().add(new T.Vector3(size.x*dx,size.y*dy,size.z*dz)).project(camera);
      if (!finite(ndc)) throw Error('Invalid handle projection');
      bounds.expandByPoint(new T.Vector2(ndc.x,ndc.y));
    }
    bounds.intersect(new T.Box2(new T.Vector2(-1,-1),new T.Vector2(1,1)));
    let picked = false;
    const fractions = [.5,.25,.75,.125,.875,.375,.625,.0625,.9375];
    search: for (const fx of fractions) for (const fy of fractions) {
      if (bounds.isEmpty()) break search;
      const along=(a,b,f)=>a+(b-a)*f;
      ray.setFromCamera({x:along(bounds.min.x,bounds.max.x,fx),y:along(bounds.min.y,bounds.max.y,fy)},camera);
      const hit=ray.intersectObjects(roots,true)[0];
      let obj=hit?.object;
      while (obj && !roots.includes(obj)) obj=obj.parent;
      if (obj===h.mesh) { picked=true; break search; }
    }
    if (!picked) row.flags.push({id:h.id,reason:'miss',t:rounded(state.t)});
  }
}

function contact(vp, sim, rig, init) {
  const T=vp.THREE;
  // Probe the exact instant of first contact using independent kinematics.
  if (sim.code==='FİZ.12.1.3') {
    const st=init();
    const d=.85+.05*(st.m1+st.m2);
    const t=(st.x2-st.x1-d)/(st.v1-st.v2);
    const measure=time=>{
      const s=init();
      s.t=time;
      sim.update(s,time);
      sim.update3D(vp,rig,s,0);
      vp.simRoot.updateMatrixWorld(true);
      // Facing bumper surfaces only. The contact shadow planes extend beyond the carts.
      const gap = (s.x2-s.x1-d)*.43;
      const center=rig.p1.getWorldPosition(new T.Vector3());
      const direction=new T.Vector3(1,0,0);
      const ray=new T.Raycaster(center,direction);
      const right=ray.intersectObject(rig.p2,true)[0];
      const back=new T.Raycaster(rig.p2.getWorldPosition(new T.Vector3()),direction.negate());
      const left=back.intersectObject(rig.p1,true)[0];
      if (!left || !right) throw Error('Bumper ray missed');
      return {t:rounded(time),modelGap:rounded(gap),surfaceGap:rounded(right.point.x-left.point.x)};
    };
    return [measure(t-.05), measure(t-.025), measure(t)];
  }
  if (sim.code==='FİZ.12.1.4') {
    const s=init({impactB:0});
    const d=s.r1+s.r2, b=s.p1.y-s.p2.y;
    const t=(s.p2.x-s.p1.x-Math.sqrt(d*d-b*b))/s.p1.vx;
    s.t=t;
    sim.update(s,t);
    sim.update3D(vp,rig,s,0);
    vp.simRoot.updateMatrixWorld(true);
    const skirt=o=>{
      const part=o.children.find(m=>m.geometry?.type==='CylinderGeometry' && m.geometry.parameters.height===.045);
      if (!part) throw Error('Missing disk skirt');
      return part;
    };
    const a=rig.p1.getWorldPosition(new T.Vector3()), c=rig.p2.getWorldPosition(new T.Vector3());
    const dist=Math.hypot(a.x-c.x,a.z-c.z);
    const left=skirt(rig.p1), right=skirt(rig.p2);
    const la=new T.Box3().setFromObject(left,true), rb=new T.Box3().setFromObject(right,true);
    const gap=rb.min.x-la.max.x;
    return [{t:rounded(t),modelGap:rounded(dist-.66*d),surfaceGap:rounded(gap),overlap:gap < -1e-6}];
  }
}

export async function auditPhysics({start=0,end=Infinity,sizes=[[960,600]],capture=false}={}) {
  const vp = new LabViewport3D(document.createElement('div'));
  if (!await vp.ensureReady()) throw Error('WebGL unavailable');
  const lab = new LabCanvas2D(document.createElement('canvas'));
  lab.resize(960,600);
  lab.insets={top:0,right:0,bottom:0,left:0};
  const rows=[];
  try {
    for (const sim of window.__ALL_SIMS__.slice(start,end)) for (const {id} of sim.screens || [{}]) {
      const row={code:sim.code,screen:id||'',title:sim.title,rays:0,hits:0,surfaces:0,handles:0,flags:[],noSurface:[],errors:[]};
      rows.push(row);
      try {
        const init=(overrides={})=>{
          const st={t:0,activeScreen:id,syncUI(){},...Object.fromEntries(sim.controls.map(c=>[c.id,c.default])),...overrides};
          sim.init?.(st);
          return st;
        };
        vp.clear();
        lab.exhibitStyle = exhibitStyle(sim);
        vp.setExhibitStyle(lab.exhibitStyle);
        const state=init();
        const rig=sim.setup3D(vp,state);
        vp.mountBenchControls3D(sim,state);
        row.samples=[];
        for (let i=0;i<=180;i++) {
          if (i && !state.finished) {
            state.t+=1/60;
            sim.update?.(state,1/60);
          }
          if (![0,43,180].includes(i)) continue;
          const read=()=>{const m=sim.measure(state);return JSON.stringify([m.metrics,m.row,m.plot?.point]);};
          const before=read();
          lab.zoom=1;
          lab.beginFrame();
          sim.render2D(lab,state);
          lab.endFrame();
          if (before!==read()) throw Error('2D changed model readings');
          if (capture && i===43) row.images={canvas:lab.canvas.toDataURL('image/jpeg',.90).split(',')[1]};
          sim.update3D(vp,rig,state,0);
          vp.syncBenchControls3D(state);
          if (before!==read()) throw Error('3D changed model readings');
          for (const [width,height] of sizes) {
            vp.resize(width,height);
            if (i===43) {
              vp.render();
              if (capture) (row.images??={})[width]=vp.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1];
              const gl=vp.renderer.getContext();
              if (gl.getError()) throw Error('WebGL error');
            } else if (vp._frameInstruments) {
              vp._frameMeterFaces();
              vp._frameInstruments=false;
            }
            vp.camera.updateMatrixWorld(true);
            checkFrame(vp,row);
            const offset=row.flags.length;
            snapshot(vp,state,row);
            for(const f of row.flags.slice(offset)) f.width=width;
            row.samples.push({width,step:i,zoom:rounded(vp.camera.zoom)});
          }
        }
        row.gravityInput=sim.controls.filter(c=>['g','gVal','gravity','planet'].includes(c.id)).map(c=>[c.id,state[c.id]]);
        if (sim.code==='FİZ.11.1.1-vakum') {
          const mars=init({planet:'mars',H:6,vacuum:1});
          const m=sim.measure(mars);
          row.mars={gravity:m.row[1],impact:m.metrics[3].value,
            calculation:buildPhysicsSolution(sim,mars,m).steps.map(s=>s.math)};
        }
        if (sim.code==='FİZ.12.1.3') {
          const run=init();
          row.travel=[];
          for (let i=1;i<=109;i++) {
            run.t+=1/60;
            sim.update(run,1/60);
            if (i!==101 && i!==109) continue;
            sim.update3D(vp,rig,run,0);
            row.travel.push({t:rounded(run.t),x:rounded(run.x2),meshX:rounded(rig.p2.position.x),finished:run.finished});
          }
        }
        row.contact=contact(vp,sim,rig,init);
        if (row.contact?.some(p=>Math.abs(p.surfaceGap-p.modelGap)>1e-5 || p.overlap))
          throw Error('Geometry and collision time disagree');
        if (row.travel?.some(p=>Math.abs(p.meshX-.43*p.x)>1e-5))
          throw Error('Cart stopped before end of track');
      } catch(e) { row.errors.push(String(e.stack || e).slice(0,350)); }
    }
  } finally { vp.dispose(); }
  return {defaultGravity:CONST.g,rows};
}
