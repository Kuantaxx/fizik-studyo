/**
 * TYMM FİZİK ŞEHRİ — Living World, Dynamic Weather VFX, Micro-Life & World Progression
 * Adds:
 * - GPU camera-wrapping rain & wind breeze particles (1 draw call each)
 * - Sculpted drifting cloud layer synced to wind & lighting mood
 * - Instanced seagull flock with vertex-shader wing flapping (1 draw call)
 * - Autonomous campus electric shuttles using assets/models/city_car.glb (with fallback)
 * - Night-sky orbital satellite pass + interactive TUA Rocket Launch demo
 * - Diegetic ground hover/selection ring & campus progression beacons
 * - 8 collectible floating 3D Science Holocards (raycast + proximity pickup)
 */

import { loadCityGLB } from './postfx_and_glb.js';

export const WORLD_COLLECTIBLES = Object.freeze([
  { id: 'card-saat',   title: 'Galileo Zaman Ölçümü',     campusId: 'grade9',  pos: [-74, 9.2, -74],   color: '#0EA5E9', fact: 'İp uzunluğu aynıyken farklı kütlelerle ölçtüğün salınım sürelerini karşılaştır.' },
  { id: 'card-dalga',  title: 'Huygens Dalga Cephesi',    campusId: 'grade10', pos: [-66, 8.6, 86],    color: '#F59E0B', fact: 'Su derinliği değiştiğinde dalganın sürati için ne gözledin?' },
  { id: 'card-gozlem', title: 'Kepler Yörünge Yasası',    campusId: 'grade11', pos: [96, 10.0, -92],   color: '#00B8D9', fact: 'Gezegenin eşit sürelerde taradığı alanları karşılaştır.' },
  { id: 'card-halka',  title: 'Merkezcil İvme Halkası',   campusId: 'grade12', pos: [74, 9.4, 88],     color: '#7C3AED', fact: 'Dönen bir cismin hız ve ivme okları hangi yönleri gösteriyor?' },
  { id: 'card-meydan', title: 'Ay Yıldız Optik Yansıma',  campusId: 'meydan',  pos: [14, 8.2, 16],     color: '#EF4444', fact: 'Durgun ve dalgalı suda yansıyan görüntüleri karşılaştır.' },
  { id: 'card-muze',   title: 'İbn-i Heysem Optik',       campusId: 'museum',  pos: [-136, 9.0, -90],  color: '#D97706', fact: 'Bir cismi görebilmek için ışığın hangi yolu izlemesi gerekir?' },
  { id: 'card-tua',    title: 'Kaçış Hızı & Yörünge',     campusId: 'tua',     pos: [52, 9.6, -152],   color: '#38BDF8', fact: 'Bir cismin yörüngesini terk edebilmesi hangi koşullara bağlıdır?' },
  { id: 'card-ty100',  title: 'Arşimet & Kıyı Mühendisliği', campusId: 'ty100', pos: [118, 8.8, -12],  color: '#10B981', fact: 'Yüklenen bir geminin su hattı ile taşan suyu karşılaştır.' }
]);

export function createCityLivingWorld(THREE, {
  scene,
  destinations = [],
  baseUrl = '',
  initialCollectedIds = [],
  onCollectCard = null
} = {}) {
  const root = new THREE.Group();
  root.name = 'CityLivingWorld';
  scene.add(root);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  let weatherMode = 'clear';
  let lightingMode = 'day';
  let quality = 'high';
  let disposed = false;

  // ---------------------------------------------------------------------------
  // 1. GPU CAMERA-WRAPPING RAIN STREAKS (1 Draw Call)
  // ---------------------------------------------------------------------------
  const RAIN_COUNT = 1600;
  const rainOffsets = new Float32Array(RAIN_COUNT * 3);
  const rainSeeds = new Float32Array(RAIN_COUNT);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainOffsets[i * 3]     = (Math.random() - 0.5) * 180;
    rainOffsets[i * 3 + 1] = Math.random() * 96;
    rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 180;
    rainSeeds[i] = Math.random();
  }
  const rainGeo = trackGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainOffsets, 3));
  rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(rainSeeds, 1));
  const rainUniforms = {
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3() },
    uOpacity: { value: 0 },
    uWind: { value: 1 },
    uColor: { value: new THREE.Color('#c8e4ff') }
  };
  const rainMat = trackMat(new THREE.ShaderMaterial({
    uniforms: rainUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform vec3 uCamPos;
      uniform float uWind;
      varying float vAlpha;
      void main() {
        vec3 box = vec3(180.0, 96.0, 180.0);
        vec3 p = position;
        p.y -= uTime * (46.0 + aSeed * 18.0);
        p.x += uTime * 6.5 * uWind;
        vec3 rel = mod(p - uCamPos + box * 0.5, box) - box * 0.5;
        vec3 worldPos = uCamPos + rel;
        worldPos.y = max(3.5, worldPos.y);
        vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(240.0 / max(8.0, -mvPos.z), 1.5, 5.2);
        vAlpha = smoothstep(90.0, 18.0, length(rel.xz)) * (0.45 + 0.55 * aSeed);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        // Elongated vertical rain streak
        float streak = smoothstep(0.16, 0.02, abs(c.x)) * smoothstep(0.5, 0.08, abs(c.y));
        float a = streak * vAlpha * uOpacity;
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `
  }));
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.frustumCulled = false;
  rainPoints.visible = false;
  root.add(rainPoints);

  // ---------------------------------------------------------------------------
  // 2. WIND BREEZE / COASTAL SPRAY MOTES (1 Draw Call)
  // ---------------------------------------------------------------------------
  const WIND_COUNT = 260;
  const windPos = new Float32Array(WIND_COUNT * 3);
  const windSeed = new Float32Array(WIND_COUNT);
  for (let i = 0; i < WIND_COUNT; i++) {
    windPos[i * 3]     = (Math.random() - 0.5) * 320;
    windPos[i * 3 + 1] = 6 + Math.random() * 44;
    windPos[i * 3 + 2] = (Math.random() - 0.5) * 300;
    windSeed[i] = Math.random();
  }
  const windGeo = trackGeo(new THREE.BufferGeometry());
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  windGeo.setAttribute('aSeed', new THREE.BufferAttribute(windSeed, 1));
  const windUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1 },
    uOpacity: { value: 0.14 }
  };
  const windMat = trackMat(new THREE.ShaderMaterial({
    uniforms: windUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uWind;
      varying float vA;
      void main() {
        vec3 p = position;
        float speed = (10.0 + aSeed * 12.0) * uWind;
        p.x = mod(p.x + uTime * speed + 170.0, 340.0) - 170.0;
        p.y += sin(uTime * 1.4 + aSeed * 12.0) * 2.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(160.0 / max(15.0, -mv.z), 1.6, 4.5);
        vA = 0.4 + 0.6 * sin(uTime * 2.0 + aSeed * 6.28);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float a = smoothstep(0.5, 0.05, d) * vA * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.86, 0.95, 1.0, a);
      }
    `
  }));
  const windPoints = new THREE.Points(windGeo, windMat);
  windPoints.frustumCulled = false;
  root.add(windPoints);

  // ---------------------------------------------------------------------------
  // 3. DRIFTING SCULPTED SKY CLOUDS (InstancedMesh)
  // ---------------------------------------------------------------------------
  const CLOUD_PUFFS = 42;
  const cloudGeo = trackGeo(new THREE.IcosahedronGeometry(1, 1));
  const cloudMat = trackMat(new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  }));
  const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, CLOUD_PUFFS);
  cloudMesh.frustumCulled = false;
  const cloudData = [];
  for (let c = 0; c < 14; c++) {
    // Keep clouds well above default camera altitude (y=175) & toward distant horizon so they never veil the campus
    const cx = -420 + (c / 14) * 840 + (Math.sin(c * 4.3) * 35);
    const cy = 265 + (c % 3) * 20;
    const cz = -360 + ((c * 97) % 260);
    const spd = 2.4 + (c % 4) * 0.7;
    for (let p = 0; p < 3; p++) {
      cloudData.push({
        baseX: cx + (p - 1) * 18,
        y: cy + (p === 1 ? 4.5 : 0),
        z: cz + (p === 1 ? 0 : (p - 1) * 6),
        sx: p === 1 ? 26 : 19,
        sy: p === 1 ? 9.5 : 6.8,
        sz: p === 1 ? 15 : 12,
        spd
      });
    }
  }
  root.add(cloudMesh);

  // ---------------------------------------------------------------------------
  // 4. INSTANCED SEAGULL FLOCK WITH VERTEX-SHADER WING FLAPPING (1 Draw Call)
  // ---------------------------------------------------------------------------
  const BIRD_COUNT = 22;
  const wingVerts = new Float32Array([
    // Left wing
     0.0, 0.0,  0.32,  -1.45, 0.14,  0.04,   0.0, 0.0, -0.42,
    // Right wing
     0.0, 0.0, -0.42,   1.45, 0.14,  0.04,   0.0, 0.0,  0.32
  ]);
  const birdGeo = trackGeo(new THREE.BufferGeometry());
  birdGeo.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
  birdGeo.computeVertexNormals();
  const birdPhases = new Float32Array(BIRD_COUNT);
  const birdData = [];
  for (let i = 0; i < BIRD_COUNT; i++) {
    birdPhases[i] = i * 0.93;
    const coastal = i < 14;
    birdData.push({
      cx: coastal ? (i % 2 === 0 ? 55 : -25) : 0,
      cz: coastal ? (125 + (i % 5) * 14) : 12,
      rx: 42 + (i % 6) * 16,
      rz: 26 + (i % 5) * 12,
      alt: 24 + (i % 7) * 5.2,
      speed: (coastal ? 0.19 : 0.14) + (i % 4) * 0.025,
      dir: i % 2 === 0 ? 1 : -1,
      phase: i * 1.17
    });
  }
  birdGeo.setAttribute('aBirdPhase', new THREE.InstancedBufferAttribute(birdPhases, 1));
  const birdUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 }
  };
  const birdMat = trackMat(new THREE.ShaderMaterial({
    uniforms: birdUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float aBirdPhase;
      uniform float uTime;
      varying float vSpan;
      void main() {
        vec3 p = position;
        float flap = sin(uTime * 6.8 + aBirdPhase) * 0.56;
        p.y += abs(p.x) * flap;
        vSpan = abs(p.x);
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying float vSpan;
      void main() {
        vec3 dayCol = mix(vec3(0.96, 0.97, 0.99), vec3(0.72, 0.77, 0.84), smoothstep(0.6, 1.4, vSpan));
        vec3 col = mix(dayCol, vec3(0.45, 0.56, 0.72), uNight * 0.75);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  }));
  const birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, BIRD_COUNT);
  birdMesh.frustumCulled = false;
  root.add(birdMesh);

  // ---------------------------------------------------------------------------
  // 5. AUTONOMOUS CAMPUS ELECTRIC SHUTTLES (city_car.glb + procedural fallback)
  // ---------------------------------------------------------------------------
  // Route electric campus shuttles along the solid northern coastal promenade (avoids water & central pedestrian island)
  const shuttleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-124, 3.8, -124),
    new THREE.Vector3(-58,  3.8, -128),
    new THREE.Vector3(12,   3.8, -132),
    new THREE.Vector3(82,   3.8, -128),
    new THREE.Vector3(82,   3.8, -136),
    new THREE.Vector3(12,   3.8, -140),
    new THREE.Vector3(-58,  3.8, -136),
    new THREE.Vector3(-124, 3.8, -132)
  ], true, 'catmullrom', 0.35);

  const shuttles = [];
  const shuttleHeadlightMats = [];
  const fallbackShuttleDisposables = [];
  const fallbackHeadlightMats = new Set();
  const shuttleGroup = new THREE.Group();
  shuttleGroup.name = 'CampusShuttles';
  root.add(shuttleGroup);

  function trackFallback(item) {
    fallbackShuttleDisposables.push(item);
    return item;
  }

  function disposeFallbackShuttles() {
    for (const item of fallbackShuttleDisposables) item?.dispose?.();
    fallbackShuttleDisposables.length = 0;
    for (let i = shuttleHeadlightMats.length - 1; i >= 0; i--) {
      if (fallbackHeadlightMats.has(shuttleHeadlightMats[i])) shuttleHeadlightMats.splice(i, 1);
    }
    fallbackHeadlightMats.clear();
  }

  function buildProceduralShuttle(colorHex) {
    const g = new THREE.Group();
    const bodyMat = trackFallback(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.28 }));
    const glassMat = trackFallback(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.16, metalness: 0.65 }));
    const headMat = trackFallback(new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe599, emissiveIntensity: 0.25 }));
    shuttleHeadlightMats.push(headMat);
    fallbackHeadlightMats.add(headMat);
    const body = new THREE.Mesh(trackFallback(new THREE.BoxGeometry(2.1, 1.05, 4.4)), bodyMat);
    body.position.y = 0.82;
    const cabin = new THREE.Mesh(trackFallback(new THREE.BoxGeometry(1.85, 0.72, 2.55)), glassMat);
    cabin.position.set(0, 1.56, -0.1);
    const hlL = new THREE.Mesh(trackFallback(new THREE.BoxGeometry(0.42, 0.22, 0.14)), headMat);
    hlL.position.set(-0.62, 0.85, 2.22);
    const hlR = hlL.clone();
    hlR.position.x = 0.62;
    g.add(body, cabin, hlL, hlR);
    return g;
  }

  const shuttleColors = [0x0ea5e9, 0x10b981, 0xf59e0b];
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Group();
    const fallback = buildProceduralShuttle(shuttleColors[i]);
    slot.add(fallback);
    shuttleGroup.add(slot);
    shuttles.push({ group: slot, offset: i / 3, speed: 0.017 + i * 0.0015 });
  }

  // Upgrade shuttles seamlessly with assets/models/city_car.glb when available
  if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
    const carUrl = baseUrl ? new URL('assets/models/city_car.glb', baseUrl).href : 'assets/models/city_car.glb';
    loadCityGLB(THREE, carUrl, { clone: true }).then((glbRoot) => {
      if (disposed || !glbRoot) return;
      const box = new THREE.Box3().setFromObject(glbRoot);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const targetScale = 4.6 / maxDim;
      const sharedHlGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.18, 0.16));
      const sharedHlMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff4d1, emissive: 0xffdf8e, emissiveIntensity: lightingMode === 'night' ? 2.4 : (lightingMode === 'dusk' ? 1.15 : 0.15) }));
      for (let i = 0; i < shuttles.length; i++) {
        const inst = i === 0 ? glbRoot : glbRoot.clone(true);
        inst.scale.setScalar(targetScale);
        inst.position.y = -box.min.y * targetScale;
        const slot = shuttles[i].group;
        while (slot.children.length) slot.remove(slot.children[0]);
        slot.add(inst);
        // Add subtle headlight glow bars for night readability
        const hl = new THREE.Mesh(sharedHlGeo, sharedHlMat);
        hl.position.set(0, 0.9, 2.25);
        slot.add(hl);
      }
      disposeFallbackShuttles();
      shuttleHeadlightMats.push(sharedHlMat);
    }).catch(() => {});
  }

  // ---------------------------------------------------------------------------
  // 6. NIGHT ORBITAL SATELLITE + INTERACTIVE TUA ROCKET LAUNCH SHOW
  // ---------------------------------------------------------------------------
  const satGroup = new THREE.Group();
  const satCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  const satGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }));
  const satCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.1, 0)), satCoreMat);
  const satHalo = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.8, 10, 10)), satGlowMat);
  const satWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.14, 1.4)), trackMat(new THREE.MeshBasicMaterial({ color: 0x60a5fa })));
  satGroup.add(satCore, satHalo, satWing);
  satGroup.visible = false;
  root.add(satGroup);

  // TUA Rocket Launch Demo
  const rocketGroup = new THREE.Group();
  const rocketBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.95, 7.2, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.25 }))
  );
  const rocketNose = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.62, 2.2, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }))
  );
  rocketNose.position.y = 4.7;
  const rocketPlumeMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffb74d,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending
  }));
  const rocketPlume = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.35, 6.2, 10)), rocketPlumeMat);
  rocketPlume.rotation.x = Math.PI;
  rocketPlume.position.y = -6.4;
  const rocketLight = new THREE.PointLight(0xff9d42, 0, 140, 1.4);
  rocketLight.position.y = -5.0;
  rocketGroup.add(rocketBody, rocketNose, rocketPlume, rocketLight);
  rocketGroup.visible = false;
  root.add(rocketGroup);

  const rocketState = { active: false, t: 0, dur: 9.5 };
  function triggerRocketLaunch() {
    rocketState.active = true;
    rocketState.t = 0;
    rocketGroup.visible = true;
    rocketGroup.position.set(49, 10, -176);
    rocketGroup.rotation.set(0, 0, 0);
    return true;
  }

  // ---------------------------------------------------------------------------
  // 7. CLEAN ARCHITECTURAL CAMPUS (No colored rooftop light beams / floating icons)
  // ---------------------------------------------------------------------------
  function setHighlightTarget() {
    // Intentionally disabled: keep buildings clean without glowing ground rings.
  }

  function setDistrictProgress() {
    // Intentionally disabled: keep rooftops clean without colored beacon lights.
  }

  // ---------------------------------------------------------------------------
  // 8. SCIENCE DISCOVERY COLLECTIBLES (Minimal 3D markers + click & proximity pickup)
  // ---------------------------------------------------------------------------
  const collectedIds = new Set(initialCollectedIds || []);
  const collectibleGroup = new THREE.Group();
  collectibleGroup.name = 'CityCollectibles';
  root.add(collectibleGroup);

  const markerCoreGeo = trackGeo(new THREE.OctahedronGeometry(1.15, 0));
  const markerRingGeo = trackGeo(new THREE.TorusGeometry(1.75, 0.11, 6, 20));
  const collectibleNodes = new Map();
  const collectiblePickTargets = [];

  for (let i = 0; i < WORLD_COLLECTIBLES.length; i++) {
    const item = WORLD_COLLECTIBLES[i];
    const holder = new THREE.Group();
    holder.position.set(item.pos[0], item.pos[1], item.pos[2]);
    holder.visible = !collectedIds.has(item.id);

    const coreMat = trackMat(new THREE.MeshStandardMaterial({
      color: item.color,
      emissive: item.color,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.92
    }));
    const core = new THREE.Mesh(markerCoreGeo, coreMat);
    core.userData.collectibleId = item.id;

    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: item.color,
      transparent: true,
      opacity: 0.55
    }));
    const ring = new THREE.Mesh(markerRingGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.35;
    ring.userData.collectibleId = item.id;

    holder.add(core, ring);
    collectibleGroup.add(holder);
    collectibleNodes.set(item.id, { holder, core, ring, baseY: item.pos[1], phase: i * 0.85 });
    collectiblePickTargets.push(core, ring);
  }

  function markCollected(cardId) {
    if (!cardId || collectedIds.has(cardId)) return null;
    const item = WORLD_COLLECTIBLES.find((c) => c.id === cardId);
    if (!item) return null;
    collectedIds.add(cardId);
    const node = collectibleNodes.get(cardId);
    if (node) node.holder.visible = false;
    onCollectCard?.(item, collectedIds.size, WORLD_COLLECTIBLES.length);
    return item;
  }

  function syncCollectedIds(ids = []) {
    collectedIds.clear();
    for (const id of ids) collectedIds.add(id);
    for (const [id, node] of collectibleNodes) {
      node.holder.visible = !collectedIds.has(id);
    }
  }

  function pickCollectible(raycaster) {
    if (!raycaster || collectedIds.size >= WORLD_COLLECTIBLES.length) return null;
    const activeTargets = collectiblePickTargets.filter((m) => m.parent?.visible);
    if (!activeTargets.length) return null;
    const hits = raycaster.intersectObjects(activeTargets, false);
    if (!hits.length) return null;
    const cardId = hits[0].object?.userData?.collectibleId;
    return cardId ? markCollected(cardId) : null;
  }

  function checkProximityCollect(worldPos, radius = 17.5) {
    if (!worldPos) return null;
    const rSq = radius * radius;
    for (let i = 0; i < WORLD_COLLECTIBLES.length; i++) {
      const item = WORLD_COLLECTIBLES[i];
      if (collectedIds.has(item.id)) continue;
      const dx = worldPos.x - item.pos[0];
      const dz = worldPos.z - item.pos[2];
      if (dx * dx + dz * dz <= rSq) {
        return markCollected(item.id);
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // STATE & PER-FRAME UPDATE (Zero GC Allocations)
  // ---------------------------------------------------------------------------
  const dummy = new THREE.Object3D();
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function setWeather(mode = 'clear') {
    weatherMode = mode || 'clear';
    rainPoints.visible = weatherMode === 'rain' && quality !== 'low';
    windPoints.visible = (weatherMode === 'wind' || weatherMode === 'rain') && quality !== 'low';
    windUniforms.uOpacity.value = weatherMode === 'wind' ? 0.34 : (weatherMode === 'rain' ? 0.22 : 0.0);
    cloudMat.opacity = weatherMode === 'rain' ? 0.56 : (weatherMode === 'fog' ? 0.48 : 0.24);
  }

  function setLighting(mode = 'day') {
    lightingMode = mode || 'day';
    const isNight = lightingMode === 'night';
    const isDusk = lightingMode === 'dusk';
    birdUniforms.uNight.value = isNight ? 1 : (isDusk ? 0.45 : 0);
    if (isNight) {
      cloudMat.color.setHex(0x1f3659);
      rainUniforms.uColor.value.setHex(0x88b8ea);
    } else if (isDusk) {
      cloudMat.color.setHex(0xffc9a3);
      rainUniforms.uColor.value.setHex(0xe8c4b0);
    } else {
      cloudMat.color.setHex(0xffffff);
      rainUniforms.uColor.value.setHex(0xd4ecff);
    }
    const hlInt = isNight ? 2.4 : (isDusk ? 1.15 : 0.15);
    for (let i = 0; i < shuttleHeadlightMats.length; i++) {
      shuttleHeadlightMats[i].emissiveIntensity = hlInt;
    }
  }

  function setQuality(q = 'high') {
    quality = q;
    rainPoints.visible = weatherMode === 'rain' && quality !== 'low';
    windPoints.visible = (weatherMode === 'wind' || weatherMode === 'rain') && quality !== 'low';
    cloudMesh.visible = quality !== 'low';
  }

  function update(dt, elapsed, { camera, windEff = 1, reduced = false } = {}) {
    if (disposed) return;

    // 1. Rain & Breeze GPU shaders
    if (rainPoints.visible && camera) {
      rainUniforms.uTime.value = elapsed;
      rainUniforms.uCamPos.value.copy(camera.position);
      rainUniforms.uWind.value = windEff;
      rainUniforms.uOpacity.value += (0.72 - rainUniforms.uOpacity.value) * Math.min(1, dt * 4);
    }
    if (windPoints.visible) {
      windUniforms.uTime.value = elapsed;
      windUniforms.uWind.value = windEff;
    }

    // 2. Drifting sky clouds
    if (cloudMesh.visible) {
      for (let i = 0; i < cloudData.length; i++) {
        const cd = cloudData[i];
        const x = (((cd.baseX + elapsed * cd.spd * windEff + 420) % 840 + 840) % 840) - 420;
        dummy.position.set(x, cd.y, cd.z);
        dummy.rotation.set(0, i * 0.4, 0);
        dummy.scale.set(cd.sx, cd.sy, cd.sz);
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, dummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Instanced seagulls
    if (!reduced) {
      birdUniforms.uTime.value = elapsed;
      for (let i = 0; i < birdData.length; i++) {
        const b = birdData[i];
        const ang = (elapsed * b.speed * b.dir) + b.phase;
        const x = b.cx + Math.cos(ang) * b.rx;
        const z = b.cz + Math.sin(ang) * b.rz;
        const y = b.alt + Math.sin(elapsed * 0.9 + b.phase) * 2.4;
        const tx = -Math.sin(ang) * b.rx * b.dir;
        const tz =  Math.cos(ang) * b.rz * b.dir;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, Math.atan2(tx, tz), Math.sin(ang) * 0.16);
        dummy.scale.setScalar(1.05 + (i % 3) * 0.16);
        dummy.updateMatrix();
        birdMesh.setMatrixAt(i, dummy.matrix);
      }
      birdMesh.instanceMatrix.needsUpdate = true;
    }

    // 4. Autonomous campus electric shuttles
    if (!reduced) {
      for (let i = 0; i < shuttles.length; i++) {
        const s = shuttles[i];
        const u = (s.offset + elapsed * s.speed) % 1;
        shuttleCurve.getPointAt(u, tmpPos);
        shuttleCurve.getTangentAt(u, tmpTan);
        s.group.position.copy(tmpPos);
        tmpLook.addVectors(tmpPos, tmpTan);
        s.group.lookAt(tmpLook);
      }
    }

    // 5. Night orbital satellite pass
    const showSat = lightingMode === 'night' || lightingMode === 'dusk';
    satGroup.visible = showSat;
    if (showSat) {
      const u = (elapsed * 0.028) % 1;
      const sx = -260 + u * 520;
      const sy = 165 + Math.sin(u * Math.PI) * 55;
      const sz = -170 + Math.cos(u * Math.PI) * 85;
      satGroup.position.set(sx, sy, sz);
      satGroup.rotation.y = elapsed * 0.6;
      satGroup.rotation.z = 0.35;
      satGlowMat.opacity = (lightingMode === 'night' ? 0.58 : 0.25) * Math.sin(u * Math.PI);
    }

    // 6. TUA Rocket launch animation
    if (rocketState.active) {
      rocketState.t += dt;
      const p = rocketState.t / rocketState.dur;
      if (p >= 1) {
        rocketState.active = false;
        rocketGroup.visible = false;
        rocketLight.intensity = 0;
      } else {
        const climb = Math.pow(p, 2.35) * 380;
        const pitchCurve = Math.pow(p, 2.1) * 0.42;
        rocketGroup.position.set(49 + Math.sin(pitchCurve) * climb * 0.45, 10 + climb, -176 - Math.cos(pitchCurve) * climb * 0.12);
        rocketGroup.rotation.z = -pitchCurve;
        const flicker = 0.85 + 0.3 * Math.sin(elapsed * 42);
        rocketPlume.scale.set(1, (0.9 + p * 1.4) * flicker, 1);
        rocketLight.intensity = (1 - p) * 240 * flicker;
      }
    }

    // 7. Gentle hover animation for uncollected 3D science markers
    if (!reduced && collectedIds.size < WORLD_COLLECTIBLES.length) {
      for (const node of collectibleNodes.values()) {
        if (!node.holder.visible) continue;
        node.holder.position.y = node.baseY + Math.sin(elapsed * 2.1 + node.phase) * 0.55;
        node.core.rotation.y = elapsed * 1.15 + node.phase;
        node.ring.rotation.z = -elapsed * 0.75;
      }
    }
  }

  return {
    root,
    setWeather,
    setLighting,
    setQuality,
    setHighlightTarget,
    setDistrictProgress,
    triggerRocketLaunch,
    isRocketActive: () => rocketState.active,
    pickCollectible,
    checkProximityCollect,
    syncCollectedIds,
    getCollectedCount: () => collectedIds.size,
    getTotalCollectibles: () => WORLD_COLLECTIBLES.length,
    update,
    dispose() {
      disposed = true;
      disposeFallbackShuttles();
      scene.remove(root);
      for (const item of disposables) item?.dispose?.();
      disposables.length = 0;
    }
  };
}
