// Rendering and camera shared by the nine Serbest Lab workbenches.
import { getStudioTheme } from './design_tokens.js';
import { ensureThree, getThree } from './three_loader.js';

const VERTICAL_BASE = { mechanics: 478, fluids: 476 };
const FINISHES = {
  circuit: '#354a47', optics: '#272d35', mechanics: '#3e454e',
  waves: '#334553', fields: '#394852', fluids: '#344451',
  heat: '#424951', gas: '#45545d', quantum: '#303842',
  solidstate: '#2c3540', nuclear: '#2c313a', plasma: '#1e2633',
};

export function createSandbox3D(container) {
  const THREE = getThree();
  if (!THREE?.WebGLRenderer) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    return null;
  }
  const canvas = renderer.domElement;
  canvas.className = 'sb-canvas sb-canvas-3d';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Etkileşimli 3B deney tezgâhı');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.prepend(canvas);

  const scene = new THREE.Scene();
  function isDarkStudioBackdrop(hex) {
    const sbMode = globalThis.document?.getElementById?.('sandboxLabModal')?.dataset?.sbAppearance;
    if (sbMode === 'dark') return true;
    if (sbMode === 'light') return false;
    const c = new THREE.Color(hex || '#14171c');
    return (c.r * 0.299 + c.g * 0.587 + c.b * 0.114) < 0.5;
  }
  function makeBackdropTexture(dark) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);
    if (dark) {
      grad.addColorStop(0, '#0f1115');
      grad.addColorStop(0.52, '#171b21');
      grad.addColorStop(1, '#222730');
    } else {
      grad.addColorStop(0, '#cfd4dc');
      grad.addColorStop(0.54, '#e0e4ea');
      grad.addColorStop(1, '#eef0f4');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  let backdrop = getStudioTheme().bench;
  let darkBackdrop = isDarkStudioBackdrop(backdrop);
  let backdropTex = makeBackdropTexture(darkBackdrop);
  scene.background = backdropTex;
  scene.fog = new THREE.FogExp2(darkBackdrop ? '#171b21' : '#dfe3e9', .00024);
  let labelsVisible = true;
  const root = new THREE.Group();
  const furniture = new THREE.Group();
  scene.add(root, furniture);
  const camera = new THREE.PerspectiveCamera(38, 1, 8, 9000);
  const target = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const rayPlane = new THREE.Plane();
  const position = new THREE.Vector3();
  const panRight = new THREE.Vector3();
  const panUp = new THREE.Vector3();
  const nodes = new Map();
  const materials = new Map();
  const active = new Set();
  let bench = 'circuit';
  let width = 0, height = 0;
  let azimuth = 0, elevation = 1, distance = 1250, fittedDistance = 1250;
  let fitOptions = null;
  let contextLost = false;

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
  }

  function onContextRestored() {
    contextLost = false;
    renderer.shadowMap.needsUpdate = true;
    fit(fitOptions ?? {});
  }

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  function material(color, roughness = .45, metalness = 0) {
    const key = [color, roughness, metalness].join(':');
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    return materials.get(key);
  }

  function mesh(group, geometry, mat, x, y, z) {
    const item = new THREE.Mesh(geometry, mat);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    group.add(item);
    return item;
  }

  function box(group,w,h,d,mat,x=0,y=0,z=0) {
    return mesh(group, new THREE.BoxGeometry(w,h,d), mat, x,y,z);
  }

  function cylinder(group,rt,rb,h,mat,x=0,y=0,z=0) {
    return mesh(group, new THREE.CylinderGeometry(rt,rb,h,24), mat, x,y,z);
  }

  function label(group, value, w, h, x, y, z, facing = 'up') {
    const surface = document.createElement('canvas');
    const pxPerUnit = Math.min(28, 1024 / Math.max(1, w, h));
    surface.width = Math.max(96, Math.round(w * pxPerUnit));
    surface.height = Math.max(48, Math.round(h * pxPerUnit));
    const map = new THREE.CanvasTexture(surface);
    map.colorSpace = THREE.SRGBColorSpace;
    const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() || 8;
    map.anisotropy = Math.min(8, maxAniso);
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, depthTest:false, toneMapped:false});
    mat.userData.labOwned = true;
    const item = mesh(group, new THREE.PlaneGeometry(w,h),mat,x,y,z);
    item.castShadow = item.receiveShadow = false;
    item.renderOrder = 30;
    item.visible = labelsVisible;
    if (facing === 'up') item.rotation.x = -Math.PI / 2;
    item.userData.labLabel = surface;
    item.userData.isLabLabel = true;
    text(item, value);
    return item;
  }

  function setLabelsVisible(next) {
    labelsVisible = Boolean(next);
    root.traverse((obj) => {
      if (obj.userData?.isLabLabel) obj.visible = labelsVisible;
    });
  }

  function text(item, value) {
    const surface = item?.userData.labLabel;
    if (!surface || value === item.userData.labText) return;
    item.userData.labText = value;
    const ctx = surface.getContext('2d');
    const { width: w, height: h } = surface;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#0d1920';
    ctx.beginPath();
    ctx.roundRect(3,3,w-6,h-6,Math.min(36,h*.22));
    ctx.fill();
    ctx.lineWidth = Math.max(3,h*.042);
    ctx.strokeStyle = '#7ea6a6';
    ctx.stroke();
    ctx.font = `600 ${Math.round(Math.min(180,h*.56))}px "Inter", "SF Pro Text", system-ui, -apple-system, ui-sans-serif, sans-serif`;
    ctx.fillStyle = '#e6fff6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value ?? ''),w*.5,h*.52,w*.90);
    item.material.map.needsUpdate = true;
  }

  function pathGeometry(points,radius) {
    const controls = [];
    for (const p of points) {
      const next = new THREE.Vector3(...p);
      if (!controls.length || controls.at(-1).distanceToSquared(next) > .0001) controls.push(next);
    }
    if (controls.length < 2) return new THREE.BufferGeometry();
    const curve = new THREE.CatmullRomCurve3(controls);
    return new THREE.TubeGeometry(curve,Math.max(8,Math.min(96,controls.length*3)),radius,8,false);
  }

  function path(group,points,radius,mat) {
    return mesh(group,pathGeometry(points,radius),mat,0,0,0);
  }

  function setPath(item,points,radius) {
    const signature = `${radius}:${points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(';')}`;
    if (item.userData.labPath === signature) return;
    item.userData.labPath = signature;
    item.geometry.dispose();
    item.geometry = pathGeometry(points,radius);
  }

  function node(key,build) {
    active.add(key);
    if (!nodes.has(key)) {
      const group = new THREE.Group();
      root.add(group);
      build(group);
      nodes.set(key,group);
    }
    return nodes.get(key);
  }

  function remove(group) {
    const geometries = new Set();
    const owned = new Set(materials.values());
    const disposable = new Set();
    group.traverse(item => {
      if (item.geometry) geometries.add(item.geometry);
      for (const mat of Array.isArray(item.material) ? item.material : [item.material]) {
        if (mat && !owned.has(mat)) disposable.add(mat);
      }
    });
    group.removeFromParent();
    for (const geometry of geometries) geometry.dispose();
    for (const mat of disposable) {
      if (mat.userData.labOwned) mat.map?.dispose();
      mat.dispose();
    }
  }

  function world(x,y,offset = 0) {
    const base = VERTICAL_BASE[bench];
    return base ? [x-450,base-y,offset] : [x-450,offset,y-260];
  }

  function place(group,x,y,offset=0) {
    group.position.set(...world(x,y,offset));
  }

  function cameraUpdate() {
    const floor = Math.cos(elevation) * distance;
    camera.position.set(target.x+Math.sin(azimuth)*floor,target.y+Math.sin(elevation)*distance,target.z+Math.cos(azimuth)*floor);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function fit(options = {}) {
    fitOptions = options;
    const portrait = camera.aspect < .86;
    const vertical = Boolean(VERTICAL_BASE[bench]);
    const optionsRegion = options.region ?? null;
    const bounds = optionsRegion ?? {left:0,top:0,width:900,height:520};
    const [x,y,z] = world(bounds.left+bounds.width/2,bounds.top+bounds.height/2);
    target.set(x,vertical?Math.max(92,y-60):({optics:20,heat:44,gas:28,quantum:22,solidstate:26,nuclear:22,plasma:16}[bench] ?? 10),z);
    if (bench === 'mechanics') target.y = 128;
    if (bench === 'fluids') target.y = 166;
    azimuth = portrait ? (vertical ? .20 : -.28) : (vertical ? .18 : -.12);
    elevation = vertical ? .36 : ({ circuit:1.08,optics:1.00,waves:1.06,fields:1.06,heat:.78,gas:.86,quantum:.94,solidstate:.92,nuclear:.94,plasma:1.06 }[bench] ?? .96);
    if (options.angle === 'top') {
      azimuth = 0;
      elevation = vertical ? .06 : Math.PI / 2 - .022;
    } else if (options.angle === 'side') {
      azimuth = vertical ? .83 : .64;
      elevation = vertical ? .22 : .38;
    }
    const focusWidth = vertical ? ({ mechanics:630,fluids:650 }[bench]) : bounds.width * 0.97;
    const focusHeight = vertical ? (bench==='mechanics'?310:410) : bounds.height * Math.sin(elevation) + (bench==='heat'?108:36);
    const halfVertical = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const widthDistance = focusWidth/(2*halfVertical*Math.max(.35,camera.aspect));
    const heightDistance = focusHeight/(2*halfVertical);
    const zoomFill = portrait ? .96 : 1.06;
    fittedDistance = Math.max(widthDistance,heightDistance) / zoomFill;
    distance = fittedDistance;
    cameraUpdate();
  }

  function resize(w,h) {
    if (w === width && h === height) return;
    const oldAspect = camera.aspect;
    width=w;height=h;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w,h,false);
    if (Math.abs(oldAspect - camera.aspect) > 0.08 || !fitOptions) {
      const ratio = fittedDistance > 0 ? distance / fittedDistance : 1;
      fit(fitOptions ?? {});
      if (ratio !== 1) zoomBy(ratio);
    }
  }

  function orbit(dx,dy) {
    azimuth -= dx*.0065;
    elevation = THREE.MathUtils.clamp(elevation+dy*.006, .08, Math.PI/2-.018);
    cameraUpdate();
  }

  function zoomBy(factor) {
    distance = THREE.MathUtils.clamp(distance*factor,fittedDistance*.21,fittedDistance*2.5);
    cameraUpdate();
  }

  function pan(dx,dy) {
    const scale = distance * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov/2)) / Math.max(1,height);
    panRight.setFromMatrixColumn(camera.matrixWorld,0);
    panUp.setFromMatrixColumn(camera.matrixWorld,1);
    target.addScaledVector(panRight,-dx*scale).addScaledVector(panUp,dy*scale);
    cameraUpdate();
  }

  function aimAt(point) {
    if (!point) return;
    target.set(...world(point.x,point.y,VERTICAL_BASE[bench] ? 0 : 32));
    distance = Math.min(distance, 410);
    cameraUpdate();
  }

  function screenRay(clientX,clientY,rect) {
    pointer.set(2*(clientX-rect.left)/rect.width-1,1-2*(clientY-rect.top)/rect.height);
    raycaster.setFromCamera(pointer,camera);
  }

  function logical(p) {
    return VERTICAL_BASE[bench] ? {x:p.x+450,y:VERTICAL_BASE[bench]-p.y} : {x:p.x+450,y:p.z+260};
  }

  function pick(clientX,clientY,rect) {
    screenRay(clientX,clientY,rect);
    for (const hit of raycaster.intersectObjects(root.children,true)) {
      let item=hit.object;
      while (item && item!==root) {
        if (!item.visible || item.userData.labNoPick) break;
        if (item.userData.labPoint) {
          return {logical:item.userData.labPoint,projected:logical(hit.point),offset:VERTICAL_BASE[bench]?hit.point.z:hit.point.y};
        }
        item=item.parent;
      }
    }
    return null;
  }

  function pointAt(clientX,clientY,rect,offset=0) {
    screenRay(clientX,clientY,rect);
    rayPlane.normal.set(0,VERTICAL_BASE[bench]?0:1,VERTICAL_BASE[bench]?1:0);
    rayPlane.constant = -offset;
    return raycaster.ray.intersectPlane(rayPlane,position) ? logical(position) : null;
  }

  function clear() {
    for (const group of nodes.values()) remove(group);
    nodes.clear();
  }

  function setBench(name) {
    if (name !== bench) clear();
    bench=name;
    surface.color.set(FINISHES[bench]);
    chassis.position.y = VERTICAL_BASE[bench] ? -5 : 0;
  }

  function render(draw) {
    if (contextLost) return;
    const nextBackdrop = getStudioTheme().bench;
    const nextDark = isDarkStudioBackdrop(nextBackdrop);
    if (nextBackdrop !== backdrop || nextDark !== darkBackdrop) {
      backdrop = nextBackdrop;
      if (nextDark !== darkBackdrop) {
        darkBackdrop = nextDark;
        backdropTex?.dispose();
        backdropTex = makeBackdropTexture(darkBackdrop);
        scene.background = backdropTex;
        scene.fog.color.set(darkBackdrop ? '#171b21' : '#dfe3e9');
        if (floorMat) floorMat.color.set(darkBackdrop ? '#14171c' : '#d5dae0');
      }
    }
    active.clear();
    draw();
    for (const [key,group] of nodes) {
      if (active.has(key)) continue;
      remove(group);
      nodes.delete(key);
    }
    renderer.render(scene,camera);
  }

  const hemi = new THREE.HemisphereLight('#effaff','#657482',1.55);
  const key = new THREE.DirectionalLight('#fff3e0',2.85);
  key.position.set(-510,880,490);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-650,right:650,top:590,bottom:-590,near:80,far:1900});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=1.5;
  key.shadow.bias=-.00025;
  const fill = new THREE.DirectionalLight('#a9dafa',1.15);
  fill.position.set(430,400,-680);
  const side = new THREE.DirectionalLight('#fff5dc',.3);
  side.position.set(680,280,600);
  scene.add(hemi,key,fill,side);

  // A procedural studio environment gives polished metal and glass real reflected light.
  const environment = document.createElement('canvas');
  environment.width=512; environment.height=256;
  const studio=environment.getContext('2d');
  const background=studio.createLinearGradient(0,0,0,256);
  background.addColorStop(0,'#dce9f7');background.addColorStop(.5,'#75899b');
  background.addColorStop(.55,'#344251');background.addColorStop(1,'#14202d');
  studio.fillStyle=background; studio.fillRect(0,0,512,256);
  studio.fillStyle='#fff9e6'; studio.fillRect(35,32,138,37);
  studio.fillStyle='#d9efff'; studio.fillRect(245,48,172,27);
  studio.fillStyle='#f2f5f2'; studio.fillRect(428,89,47,51);
  const environmentMap=new THREE.CanvasTexture(environment);
  environmentMap.mapping=THREE.EquirectangularReflectionMapping;
  environmentMap.colorSpace=THREE.SRGBColorSpace;
  scene.environment=environmentMap;

  const chassis = new THREE.Group();
  const surface = new THREE.MeshStandardMaterial({color:FINISHES.circuit,roughness:.77,metalness:.13});
  const grain=document.createElement('canvas');
  grain.width=128; grain.height=128;
  const grainCtx=grain.getContext('2d');
  const grainPixels=grainCtx.createImageData(128,128);
  for (let i=0;i<grainPixels.data.length;i+=4) {
    const n=110+(i*113%193)*.18;
    grainPixels.data[i]=grainPixels.data[i+1]=grainPixels.data[i+2]=n;
    grainPixels.data[i+3]=255;
  }
  grainCtx.putImageData(grainPixels,0,0);
  surface.roughnessMap=new THREE.CanvasTexture(grain);
  surface.roughnessMap.wrapS=surface.roughnessMap.wrapT=THREE.RepeatWrapping;
  surface.roughnessMap.repeat.set(8,5);
  furniture.add(chassis);
  const steel=material('#99a8af',.32,.65);
  const frame=material('#323f47',.41,.72);
  box(chassis,922,21,542,frame,0,-14,0);
  box(chassis,907,6,527,surface,0,-3,0);
  for (const z of [-269,269]) {
    box(chassis,918,10,6,steel,0,-7,z);
    box(chassis,910,4,8,material('#17232a',.79),0,-19,z);
  }
  for (const x of [-459,459]) box(chassis,6,10,537,steel,x,-7,0);
  for (const x of [-435,435]) for (const z of [-247,247]) {
    cylinder(chassis,5,5,1.6,steel,x,.5,z);
    box(chassis,5,.8,1,frame,x,1.4,z);
  }
  for (const x of [-374,374]) for (const z of [-205,205]) {
    box(chassis,25,136,27,frame,x,-93,z);
    box(chassis,38,7,42,material('#17242a',.75),x,-163,z);
  }
  for (const x of [-374,374]) box(chassis,21,19,400,frame,x,-113,0);
  const floorMat = material(darkBackdrop ? '#14171c' : '#d5dae0', .86);
  box(furniture,4600,8,4300,floorMat,0,-171,0);

  function dispose() {
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    for (const group of nodes.values()) remove(group);
    nodes.clear();
    furniture.traverse(item => {
      if (item.geometry) item.geometry.dispose();
    });
    surface.roughnessMap?.dispose();
    surface.dispose();
    for (const mat of materials.values()) mat.dispose();
    materials.clear();
    environmentMap.dispose();
    backdropTex?.dispose();
    renderer.dispose();
    canvas.remove();
  }

  fit();
  return {THREE,canvas,root,node,material,box,cylinder,label,text,path,setPath,place,world,pick,pointAt,
    fit,resize,orbit,zoomBy,pan,aimAt,clear,setBench,render,dispose,setLabelsVisible,getLabelsVisible:()=>labelsVisible,
    scale:()=>height/(2*distance*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))};
}

export async function createSandbox3DAsync(container) {
  if (!container) return null;
  const THREE = getThree() || await ensureThree();
  if (!THREE?.WebGLRenderer) return null;
  return createSandbox3D(container);
}
