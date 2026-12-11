// Continuous terrain, street furniture and ordinary buildings around the science campuses.
const GROUND_HEIGHT = 0.19;
const STREET_HEIGHT = 0.32;
const PAVEMENT_HEIGHT = 0.334;

const COLORS = {
  asphalt: 0x55585a,
  crossStreet: 0x666664,
  curb: 0xc2b8a7,
  sidewalk: 0xb1a798,
  promenade: 0xc9bda6,
  mortar: 0x837767,
  lane: 0xd8d4c2,
  cycle: 0x895b52,
  grass: 0x849468,
  park: 0x85956c,
  path: 0xd3c5a8,
  treeDark: 0x476645,
  treeLight: 0x638252,
  trunk: 0x584637,
  steel: 0x424d4c,
  timber: 0x966c57,
  glass: 0x3e5051,
  litGlass: 0xb5ad8e,
  windowTrim: 0xb9b1a4
};

const FACADES = [
  { wall: 0xcaad91, stone: 0xe0d1b9, roof: 0x796253, awning: 0x785348 },
  { wall: 0x9c695a, stone: 0xc69680, roof: 0x64605b, awning: 0x59716a },
  { wall: 0xa8a394, stone: 0xcac4b0, roof: 0x687371, awning: 0x4c6769 },
  { wall: 0xb4aa8b, stone: 0xd0c3a6, roof: 0x75685c, awning: 0x78614f },
  { wall: 0xa8afaa, stone: 0xced1c7, roof: 0x606a6d, awning: 0x59675b }
];

function straitCenterZ(x) {
  return 99 + 3.2 * Math.sin(x * 0.018);
}

function buildGround(THREE) {
  const geometry = new THREE.PlaneGeometry(1100, 950, 96, 88).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colors = [];
  const color = new THREE.Color();
  const meadow = new THREE.Color(COLORS.grass);
  const field = new THREE.Color(0x9a9675);
  const seabed = new THREE.Color(0x28434a);
  const foothill = new THREE.Color(0x6e835c);

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const sCenter = straitCenterZ(x);
    const sDist = Math.abs(z - sCenter);
    const channelHalf = 14.5;

    // Carve the continuous Bosphorus-like river strait across the southern valley
    if (sDist < channelHalf + 4.5) {
      const t = Math.max(0, Math.min(1, (channelHalf + 4.5 - sDist) / 4.5));
      const smooth = t * t * (3 - 2 * t);
      const depth = -2.2 * smooth;
      position.setY(i, GROUND_HEIGHT + depth);
      color.copy(meadow).lerp(seabed, smooth * 0.92);
      colors.push(color.r, color.g, color.b);
      continue;
    }

    // Keep the core city & north observatory plateau flat; sculpt scenic foothills around it
    const southShore = z > sCenter + channelHalf;
    const distanceToCity = southShore
      ? Math.max(0, z - (sCenter + channelHalf + 6))
      : Math.max(Math.abs(x) - 108, z < -90 ? (-90 - z) : 0, 0);
    const landscape = Math.min(1, distanceToCity / 135);
    const grain = Math.sin(x * 0.039 - z * 0.025) * 0.15 + Math.cos(z * 0.027 + x * 0.014) * 0.17;
    const ridge = southShore
      ? (6.5 + 4.2 * Math.sin(x * 0.022) * Math.cos(z * 0.018))
      : (7.2 * Math.abs(Math.sin((x * 0.8 + z) * 0.014)) + 3.4 * Math.cos(x * 0.021));
    position.setY(i, GROUND_HEIGHT + ridge * landscape * landscape);
    color.copy(meadow)
      .lerp(field, Math.max(0, 0.28 + grain))
      .lerp(foothill, landscape * 0.42);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  // Procedural 256x256 organic meadow grass texture + bump map (eliminates flat plastic green ground!)
  let grassMap = null;
  let grassBump = null;
  if (typeof document !== 'undefined') {
    const gc = document.createElement('canvas');
    gc.width = 256;
    gc.height = 256;
    const gctx = gc.getContext('2d');
    gctx.fillStyle = '#e5ead9';
    gctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3400; i++) {
      const gx = (i * 97 + (i * i) % 53) % 256;
      const gy = (i * 149 + (i * 7) % 41) % 256;
      const h = 3 + (i % 6);
      gctx.fillStyle = i % 3 === 0 ? 'rgba(65, 92, 46, 0.22)' : (i % 3 === 1 ? 'rgba(135, 162, 92, 0.18)' : 'rgba(92, 118, 62, 0.16)');
      gctx.fillRect(gx, gy, 1.5, h);
    }
    grassMap = new THREE.CanvasTexture(gc);
    grassMap.wrapS = grassMap.wrapT = THREE.RepeatWrapping;
    grassMap.repeat.set(56, 56);
    grassMap.anisotropy = 8;
    if (THREE.SRGBColorSpace) grassMap.colorSpace = THREE.SRGBColorSpace;

    grassBump = new THREE.CanvasTexture(gc);
    grassBump.wrapS = grassBump.wrapT = THREE.RepeatWrapping;
    grassBump.repeat.set(56, 56);
  }

  const ground = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: grassMap,
      bumpMap: grassBump,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.0
    })
  );
  ground.receiveShadow = true;
  return ground;
}

function createTeakAndQuayMaps(THREE) {
  if (typeof document === 'undefined') return { teakMap: null, quayMap: null, quayBump: null, paverMap: null };
  // 1. Caulked Teak Ship Deck Planking
  const tc = document.createElement('canvas');
  tc.width = 256;
  tc.height = 256;
  const tctx = tc.getContext('2d');
  tctx.fillStyle = '#a87d51';
  tctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    tctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(255,235,205,0.08)' : 'rgba(60,35,15,0.08)';
    tctx.fillRect(0, y, 256, 15);
    tctx.fillStyle = '#3b2818';
    tctx.fillRect(0, y, 256, 1.5);
    const jx = ((y * 13) % 180) + 28;
    tctx.fillRect(jx, y, 1.5, 16);
  }
  const teakMap = new THREE.CanvasTexture(tc);
  teakMap.wrapS = teakMap.wrapT = THREE.RepeatWrapping;
  teakMap.repeat.set(2, 2);
  if (THREE.SRGBColorSpace) teakMap.colorSpace = THREE.SRGBColorSpace;

  // 2. Cut-Stone Bosphorus Quay Wall Ashlar Masonry + Waterline Weathering
  const qc = document.createElement('canvas');
  qc.width = 256;
  qc.height = 128;
  const qctx = qc.getContext('2d');
  qctx.fillStyle = '#cfc6b4';
  qctx.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 4; row++) {
    const ry = row * 32;
    qctx.fillStyle = 'rgba(45,42,36,0.22)';
    qctx.fillRect(0, ry, 256, 2);
    const shift = (row % 2) * 32;
    for (let x = shift; x < 256; x += 64) {
      qctx.fillStyle = ((x + row * 17) % 3 === 0) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)';
      qctx.fillRect(x + 2, ry + 2, 60, 28);
      qctx.fillStyle = 'rgba(45,42,36,0.18)';
      qctx.fillRect(x, ry, 2, 32);
    }
  }
  const wg = qctx.createLinearGradient(0, 86, 0, 128);
  wg.addColorStop(0, 'rgba(38,56,48,0)');
  wg.addColorStop(1, 'rgba(34,54,46,0.48)');
  qctx.fillStyle = wg;
  qctx.fillRect(0, 86, 256, 42);
  const quayMap = new THREE.CanvasTexture(qc);
  quayMap.wrapS = quayMap.wrapT = THREE.RepeatWrapping;
  quayMap.repeat.set(2, 1);
  if (THREE.SRGBColorSpace) quayMap.colorSpace = THREE.SRGBColorSpace;

  const quayBump = new THREE.CanvasTexture(qc);
  quayBump.wrapS = quayBump.wrapT = THREE.RepeatWrapping;
  quayBump.repeat.set(2, 1);

  // 3. Travertine Coastal Promenade Paving Slabs
  const pc = document.createElement('canvas');
  pc.width = 256;
  pc.height = 256;
  const pctx = pc.getContext('2d');
  pctx.fillStyle = '#dcd4c4';
  pctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      pctx.fillStyle = ((x + y) / 32) % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.04)';
      pctx.fillRect(x + 1, y + 1, 30, 30);
      pctx.strokeStyle = 'rgba(70,64,54,0.16)';
      pctx.strokeRect(x + 0.5, y + 0.5, 31, 31);
    }
  }
  const paverMap = new THREE.CanvasTexture(pc);
  paverMap.wrapS = paverMap.wrapT = THREE.RepeatWrapping;
  paverMap.repeat.set(3, 1);
  if (THREE.SRGBColorSpace) paverMap.colorSpace = THREE.SRGBColorSpace;

  return { teakMap, quayMap, quayBump, paverMap };
}

function buildBosphorusWaterfrontAndBridge(THREE, root) {
  const wf = new THREE.Group();
  wf.name = 'bosphorus-strait';
  const wfMaps = createTeakAndQuayMaps(THREE);

  // 1. Curved 5-Octave GLSL Animated Boğaz Water Shader (rich ripples, Fresnel sky reflection, sun glitter & foam wake)
  const waterGeo = new THREE.PlaneGeometry(1100, 34, 120, 6).rotateX(-Math.PI / 2);
  const wPos = waterGeo.getAttribute('position');
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const dz = wPos.getZ(i);
    wPos.setZ(i, straitCenterZ(x) + dz);
  }
  waterGeo.computeVertexNormals();
  const waterUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x093c54) },
    uShallowColor: { value: new THREE.Color(0x197b96) },
    uSkyColor: { value: new THREE.Color(0xa6dcf4) },
    uSunColor: { value: new THREE.Color(0xfff5d6) },
    uSunDir: { value: new THREE.Vector3(0.62, 0.52, 0.42).normalize() },
    uFoamColor: { value: new THREE.Color(0xe6f6fc) },
    uFerryPos: { value: new THREE.Vector2(-40, straitCenterZ(-40)) }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFoamColor;
      uniform vec2 uFerryPos;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = vWorldPos.xz;
        // 5-octave layered directional wave slopes for vivid Bosphorus surface texture
        float w1 = sin(p.x * 0.34 + p.y * 0.22 + uTime * 1.65);
        float w2 = cos(p.x * 0.27 - p.y * 0.41 + uTime * 1.32);
        float w3 = sin((p.x * 0.72 + p.y * 0.58) - uTime * 2.35) * 0.65;
        float w4 = cos((p.x * 1.35 - p.y * 1.12) + uTime * 3.1) * 0.42;
        float w5 = sin((p.x * 2.4 + p.y * 1.9) - uTime * 3.8) * 0.24;
        float nx = (w1 * 0.55 + w3 * 0.45 + w4 * 0.35 + w5 * 0.28) * 0.22;
        float nz = (w2 * 0.55 - w3 * 0.42 + w4 * 0.38 - w5 * 0.24) * 0.22;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - ndv, 2.8);

        // Bathymetry + subtle quay-wall ambient shadow along northern bank
        float bankDist = min(vUv.y, 1.0 - vUv.y);
        float shore = smoothstep(0.0, 0.26, bankDist);
        vec3 baseCol = mix(uShallowColor, uDeepColor, shore);
        float crest = smoothstep(-0.3, 0.85, w1 * 0.5 + w3 * 0.5);
        baseCol += vec3(0.04, 0.075, 0.09) * crest;
        // Dark quay contact shadow right against the stone wall
        float wallShadow = smoothstep(0.0, 0.09, vUv.y);
        baseCol *= (0.72 + 0.28 * wallShadow);

        // Fresnel sky reflection + dual-lobe sparkling sun specular
        vec3 col = mix(baseCol, uSkyColor, clamp(fresnel * 0.72, 0.0, 0.78));
        vec3 H = normalize(uSunDir + V);
        float ndh = max(dot(N, H), 0.0);
        float broadSpec = pow(ndh, 24.0) * 0.28;
        float sharpGlint = pow(ndh, 160.0) * 1.35;
        col += uSunColor * (broadSpec + sharpGlint);

        // Animated shoreline foam lapping against the stone quay
        float foamWave = 0.048 + 0.014 * sin(p.x * 0.45 + uTime * 2.6) + 0.008 * cos(p.x * 1.1 - uTime * 1.8);
        float foam = (1.0 - smoothstep(0.008, foamWave, bankDist)) * 0.62;

        // Textured frothy Kelvin V-wake trailing behind the gliding Bosphorus ferry (+X)
        vec2 dF = p - uFerryPos;
        float behind = -dF.x;
        if (behind > 1.8 && behind < 24.0) {
          float spread = 0.95 + behind * 0.21;
          float wakeEdge = abs(abs(dF.y) - spread * 0.56);
          float rippleMod = 0.72 + 0.28 * sin(behind * 2.2 - uTime * 7.5);
          float vWake = (1.0 - smoothstep(0.0, 0.95, wakeEdge)) * (1.0 - behind / 24.0) * 0.72 * rippleMod;
          float propWash = (1.0 - smoothstep(0.0, 0.95, abs(dF.y))) * (1.0 - behind / 14.0) * 0.45 * rippleMod;
          foam = max(foam, max(vWake, max(0.0, propWash)));
        }

        col = mix(col, uFoamColor, clamp(foam, 0.0, 0.84));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.32;
  wf.add(water);

  // 2. Instanced Cut-Stone Quay Wall, Travertine Promenade Slabs, Railing & Vertical Bollards
  const quayMat = new THREE.MeshStandardMaterial({
    color: 0xd8d0c0,
    map: wfMaps.quayMap,
    bumpMap: wfMaps.quayBump,
    bumpScale: 0.08,
    roughness: 0.86
  });
  const promMat = new THREE.MeshStandardMaterial({
    color: 0xe2dac9,
    map: wfMaps.paverMap,
    bumpMap: wfMaps.paverMap,
    bumpScale: 0.04,
    roughness: 0.84
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2f3c42, roughness: 0.48, metalness: 0.45 });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const segCount = 26;
  const xMin = -114;
  const xMax = 114;
  const segLen = (xMax - xMin) / segCount;
  const wallInst = new THREE.InstancedMesh(unitBox, quayMat, segCount);
  const deckInst = new THREE.InstancedMesh(unitBox, promMat, segCount);
  const railTransforms = [];
  const postTransforms = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < segCount; i++) {
    const x0 = xMin + i * segLen;
    const x1 = x0 + segLen;
    const xm = (x0 + x1) * 0.5;
    const z0 = straitCenterZ(x0) - 15.2;
    const z1 = straitCenterZ(x1) - 15.2;
    const zm = (z0 + z1) * 0.5;
    const angle = Math.atan2(z1 - z0, x1 - x0);
    const len = Math.hypot(x1 - x0, z1 - z0) + 0.12;

    dummy.position.set(xm, -0.34, zm);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(len, 1.4, 1.35);
    dummy.updateMatrix();
    wallInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(xm, 0.28, zm - 1.6);
    dummy.scale.set(len, 0.14, 3.6);
    dummy.updateMatrix();
    deckInst.setMatrixAt(i, dummy.matrix);

    if (Math.abs(xm) > 4.2 && (xm < -29.5 || xm > -18.5)) {
      railTransforms.push({ x: xm, y: 0.96, z: zm + 0.42, yaw: -angle, sx: len * 0.96 });
      railTransforms.push({ x: xm, y: 0.66, z: zm + 0.42, yaw: -angle, sx: len * 0.96 });
      for (const f of [0.15, 0.5, 0.85]) {
        const px = x0 + (x1 - x0) * f;
        const pz = straitCenterZ(px) - 15.2 + 0.42;
        postTransforms.push({ x: px, y: 0.64, z: pz, yaw: -angle });
      }
    }
  }
  wallInst.receiveShadow = true;
  wallInst.castShadow = true;
  deckInst.receiveShadow = true;
  wf.add(wallInst, deckInst);
  if (railTransforms.length) {
    const railInst = new THREE.InstancedMesh(unitBox, railMat, railTransforms.length);
    railTransforms.forEach((rt, idx) => {
      dummy.position.set(rt.x, rt.y, rt.z);
      dummy.rotation.set(0, rt.yaw, 0);
      dummy.scale.set(rt.sx, 0.055, 0.055);
      dummy.updateMatrix();
      railInst.setMatrixAt(idx, dummy.matrix);
    });
    wf.add(railInst);
  }
  if (postTransforms.length) {
    const postInst = new THREE.InstancedMesh(unitBox, railMat, postTransforms.length);
    postTransforms.forEach((pt, idx) => {
      dummy.position.set(pt.x, pt.y, pt.z);
      dummy.rotation.set(0, pt.yaw, 0);
      dummy.scale.set(0.08, 0.66, 0.08);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);
    });
    wf.add(postInst);
  }

  // 3. Signature Boğaz Suspension / Cable-Stayed Bridge at x = 0 (z = 79 -> 122)
  const bridge = new THREE.Group();
  bridge.name = 'bosphorus-bridge';
  const bridgeLen = 46;
  const bridgeMidZ = 100.5;
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x4b5359, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8d1c2, roughness: 0.72 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xd9481f, roughness: 0.46, metalness: 0.32 });
  const pylonAccent = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.06,
    roughness: 0.38,
    metalness: 0.55
  });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff4d00, emissive: 0xff4d00, emissiveIntensity: 1.4 });

  // Slightly arched road deck
  const deckGeo = new THREE.BoxGeometry(6.8, 0.48, bridgeLen);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, 2.35, bridgeMidZ);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  bridge.add(deckMesh);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.68, bridgeLen), trimMat);
    curb.position.set(side * 3.25, 2.68, bridgeMidZ);
    bridge.add(curb);
  }
  // Approach ramps connecting street height (0.32) to bridge deck (2.35)
  for (const dir of [-1, 1]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 9.5), deckMat);
    ramp.position.set(0, 1.32, bridgeMidZ + dir * (bridgeLen / 2 + 4.3));
    ramp.rotation.x = dir * 0.215;
    ramp.receiveShadow = true;
    bridge.add(ramp);
  }

  // Twin A-frame suspension pylons + instanced tensioned stay cables (64 cables in 1 draw call!)
  const pylonZs = [bridgeMidZ - 11.5, bridgeMidZ + 11.5];
  const cableMatrices = [];
  const upVec = new THREE.Vector3(0, 1, 0);
  for (const pz of pylonZs) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.0, 2.4), trimMat);
    pier.position.set(0, 0.6, pz);
    bridge.add(pier);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.75, 16.2, 1.05), pylonMat);
      leg.position.set(side * 3.15, 9.5, pz);
      leg.rotation.z = side * 0.065;
      leg.castShadow = true;
      bridge.add(leg);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), beaconMat);
      beacon.position.set(side * 2.62, 17.7, pz);
      bridge.add(beacon);

      for (const dz of [-10.0, -7.4, -4.8, -2.4, 2.4, 4.8, 7.4, 10.0]) {
        const anchorTop = new THREE.Vector3(side * 2.75, 16.0 - Math.abs(dz) * 0.18, pz);
        const anchorBot = new THREE.Vector3(side * 3.15, 2.65, pz + dz);
        const span = anchorTop.distanceTo(anchorBot);
        dummy.position.copy(anchorTop).lerp(anchorBot, 0.5);
        dummy.quaternion.setFromUnitVectors(upVec, anchorBot.clone().sub(anchorTop).normalize());
        dummy.scale.set(1, span, 1);
        dummy.updateMatrix();
        cableMatrices.push(dummy.matrix.clone());
      }
    }
    for (const cy of [7.2, 13.0, 16.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.68, 0.72), pylonAccent);
      bar.position.set(0, cy, pz);
      bridge.add(bar);
    }
  }
  const cableInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 5), cableMat, cableMatrices.length);
  cableMatrices.forEach((m, idx) => cableInst.setMatrixAt(idx, m));
  bridge.add(cableInst);
  wf.add(bridge);

  // 4. Sculpted Classic Istanbul Şehir Hatları Boğaz Vapuru (curved hull, twin decks, wheelhouse, lifeboats, spinning radar & rising steam)
  const ferry = new THREE.Group();
  ferry.name = 'bosphorus-ferry';
  const hullWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.36, metalness: 0.08 });
  const hullRedMat = new THREE.MeshStandardMaterial({ color: 0x9b2c2c, roughness: 0.55, metalness: 0.12 });
  const hullStripeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.42, metalness: 0.12 });
  const teakDeckMat = new THREE.MeshStandardMaterial({
    color: 0xb68b5c,
    map: wfMaps.teakMap,
    bumpMap: wfMaps.teakMap,
    bumpScale: 0.04,
    roughness: 0.72
  });
  const cabinGlass = new THREE.MeshStandardMaterial({
    color: 0x173142,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.12,
    roughness: 0.16,
    metalness: 0.45
  });
  const funnelYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.15 });
  const funnelBlackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 });
  const buoyOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
  const railWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.2 });

  // Sculpted ship planform hull (+X pointed bow, -X rounded stern)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.35, -0.82);
  hullShape.quadraticCurveTo(-4.85, 0, -4.35, 0.82);   // rounded cruiser stern
  hullShape.lineTo(1.85, 1.32);                        // flared midships beam
  hullShape.quadraticCurveTo(3.85, 1.15, 5.15, 0);     // sweeping sharp bow
  hullShape.quadraticCurveTo(3.85, -1.15, 1.85, -1.32);
  hullShape.closePath();

  const lowerHullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
  lowerHullGeo.rotateX(Math.PI / 2);
  const lowerHull = new THREE.Mesh(lowerHullGeo, hullRedMat);
  lowerHull.position.y = 0.08;
  ferry.add(lowerHull);

  const upperHullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.76, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 });
  upperHullGeo.rotateX(Math.PI / 2);
  const upperHull = new THREE.Mesh(upperHullGeo, hullWhiteMat);
  upperHull.position.y = 0.82;
  upperHull.castShadow = true;
  upperHull.receiveShadow = true;
  ferry.add(upperHull);

  // Teak main deck surface + emerald sheer stripe
  const deckGeoFerry = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false });
  deckGeoFerry.rotateX(Math.PI / 2);
  const mainDeck = new THREE.Mesh(deckGeoFerry, teakDeckMat);
  mainDeck.scale.set(0.95, 1, 0.92);
  mainDeck.position.y = 0.88;
  ferry.add(mainDeck);

  const sheerBand = new THREE.Mesh(deckGeoFerry, hullStripeMat);
  sheerBand.scale.set(1.012, 2.6, 1.012);
  sheerBand.position.y = 0.42;
  ferry.add(sheerBand);

  // Lower enclosed passenger saloon with curved front bulkhead & framed panoramic windows
  const saloonShape = new THREE.Shape();
  saloonShape.moveTo(-3.2, -0.88);
  saloonShape.lineTo(2.1, -0.92);
  saloonShape.quadraticCurveTo(3.05, -0.78, 3.15, 0);
  saloonShape.quadraticCurveTo(3.05, 0.78, 2.1, 0.92);
  saloonShape.lineTo(-3.2, 0.88);
  saloonShape.closePath();
  const saloonGeo = new THREE.ExtrudeGeometry(saloonShape, { depth: 0.92, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  saloonGeo.rotateX(Math.PI / 2);
  const saloon = new THREE.Mesh(saloonGeo, hullWhiteMat);
  saloon.position.y = 1.78;
  saloon.castShadow = true;
  ferry.add(saloon);

  // Framed individual panoramic windows along both saloon sides
  for (const side of [-1, 1]) {
    for (let w = 0; w < 6; w++) {
      const wx = -2.45 + w * 0.88;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.06), cabinGlass);
      win.position.set(wx, 1.42, side * 0.94);
      ferry.add(win);
    }
    // White side railings & orange lifebuoys on main deck promenade
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 0.05), railWhiteMat);
    sideRail.position.set(-0.3, 1.24, side * 1.18);
    ferry.add(sideRail);
    for (const bx of [-2.4, 1.4]) {
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 7, 12), buoyOrangeMat);
      buoy.position.set(bx, 1.16, side * 1.21);
      ferry.add(buoy);
    }
  }

  // Upper sun-deck canopy roof + railings + vertical stanchions + outdoor benches + pointed lifeboats
  const upperDeck = new THREE.Mesh(saloonGeo, teakDeckMat);
  upperDeck.scale.set(1.04, 0.14, 1.08);
  upperDeck.position.y = 1.92;
  ferry.add(upperDeck);

  // Outdoor passenger teak benches on the upper sun deck
  for (const bx of [-2.4, -1.5, 0.35]) {
    for (const side of [-0.52, 0.52]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.34), teakDeckMat);
      bench.position.set(bx, 1.98, side);
      ferry.add(bench);
    }
  }

  // Pointed double-ended lifeboat hull geometry (no egg spheres!)
  const lbShape = new THREE.Shape();
  lbShape.moveTo(-0.68, 0);
  lbShape.quadraticCurveTo(0, 0.24, 0.68, 0);
  lbShape.quadraticCurveTo(0, -0.24, -0.68, 0);
  const lbGeo = new THREE.ExtrudeGeometry(lbShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  lbGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const upRail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.045, 0.045), railWhiteMat);
    upRail.position.set(-0.4, 2.24, side * 0.96);
    ferry.add(upRail);
    // Vertical railing stanchions on upper and lower decks
    for (let sx = -3.0; sx <= 2.2; sx += 0.85) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), railWhiteMat);
      st.position.set(sx, 2.08, side * 0.96);
      ferry.add(st);
    }
    const lifeboat = new THREE.Mesh(lbGeo, hullWhiteMat);
    lifeboat.position.set(-2.05, 2.24, side * 0.88);
    ferry.add(lifeboat);
    const lbCover = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.28), buoyOrangeMat);
    lbCover.position.set(-2.05, 2.27, side * 0.88);
    ferry.add(lbCover);
  }

  // Captain's Wheelhouse (bridge) with raked front panoramic windshield & navigation lights
  const bridgeCab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.76, 1.48), hullWhiteMat);
  bridgeCab.position.set(1.35, 2.26, 0);
  ferry.add(bridgeCab);
  const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.34, 1.54), cabinGlass);
  bridgeWin.position.set(1.42, 2.38, 0);
  ferry.add(bridgeWin);
  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 1.66), hullWhiteMat);
  bridgeRoof.position.set(1.32, 2.68, 0);
  ferry.add(bridgeRoof);

  // Port (red) and Starboard (green) navigation lamps
  const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  navRed.position.set(1.65, 2.66, -0.86);
  const navGreen = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  navGreen.position.set(1.65, 2.66, 0.86);
  ferry.add(navRed, navGreen);

  // Mast + spinning marine radar scanner bar
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.45, 8), railWhiteMat);
  mast.position.set(1.25, 3.38, 0);
  ferry.add(mast);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.86), funnelBlackMat);
  radarBar.position.set(1.25, 3.82, 0);
  ferry.add(radarBar);

  // Iconic tilted yellow-and-black Şehir Hatları funnel with crimson accent band!
  const funnelGrp = new THREE.Group();
  funnelGrp.position.set(-0.45, 2.45, 0);
  funnelGrp.rotation.z = 0.16;
  const funnelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.32, 14), funnelYellowMat);
  funnelBody.scale.set(1.35, 1, 0.82);
  const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 14), funnelBlackMat);
  funnelCap.scale.set(1.35, 1, 0.82);
  funnelCap.position.y = 0.62;
  const funnelStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.16, 14), hullRedMat);
  funnelStripe.scale.set(1.36, 1, 0.83);
  funnelStripe.position.y = 0.28;
  funnelGrp.add(funnelBody, funnelCap, funnelStripe);
  ferry.add(funnelGrp);

  // Subtle rising translucent steam puffs from the funnel
  const smokePuffs = [];
  const puffGeo = new THREE.IcosahedronGeometry(0.26, 1);
  for (let p = 0; p < 4; p++) {
    const pMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.38, depthWrite: false });
    const puff = new THREE.Mesh(puffGeo, pMat);
    ferry.add(puff);
    smokePuffs.push({ mesh: puff, mat: pMat, phase: p * 0.25 });
  }

  // Crimson stern flag on tilted jackstaff
  const flagStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.15, 6), railWhiteMat);
  flagStaff.position.set(-4.35, 1.32, 0);
  flagStaff.rotation.z = 0.32;
  const sternFlag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.03), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }));
  sternFlag.position.set(-4.72, 1.66, 0);
  ferry.add(flagStaff, sternFlag);

  ferry.position.set(-40, -0.22, straitCenterZ(-40));
  ferry.userData.axis = 'x';
  wf.add(ferry);

  root.add(wf);

  let lastLightMode = '';
  return {
    ferry,
    update(dt, elapsed, lightingMode = 'day') {
      waterUniforms.uTime.value = elapsed;
      const fx = ((elapsed * 4.2 + 120) % 240) - 120;
      const fz = straitCenterZ(fx);
      const dzdx = 3.2 * 0.018 * Math.cos(fx * 0.018);
      ferry.position.set(fx, -0.22 + Math.sin(elapsed * 2.2) * 0.038, fz);
      ferry.rotation.y = -Math.atan(dzdx);
      ferry.rotation.z = Math.sin(elapsed * 1.7) * 0.014;
      radarBar.rotation.y += dt * 3.4;
      sternFlag.rotation.y = Math.sin(elapsed * 5.2) * 0.22;
      for (const sp of smokePuffs) {
        const u = (elapsed * 0.45 + sp.phase) % 1;
        sp.mesh.position.set(-0.62 - u * 2.2, 3.28 + u * 1.35, Math.sin(elapsed * 2 + sp.phase * 6) * 0.14);
        const sc = 0.55 + u * 1.35;
        sp.mesh.scale.setScalar(sc);
        sp.mat.opacity = (1 - u) * 0.34;
      }
      waterUniforms.uFerryPos.value.set(fx, fz);

      // Subtle aviation beacon pulse on bridge towers
      beaconMat.emissiveIntensity = (lightingMode === 'night' ? 2.1 : 1.1) + 0.75 * Math.sin(elapsed * 3.8);

      if (lightingMode !== lastLightMode) {
        lastLightMode = lightingMode;
        if (lightingMode === 'night') {
          waterUniforms.uDeepColor.value.setHex(0x051a2e);
          waterUniforms.uShallowColor.value.setHex(0x0c3c54);
          waterUniforms.uSkyColor.value.setHex(0x284775);
          waterUniforms.uSunColor.value.setHex(0xcbe2ff);
          waterUniforms.uFoamColor.value.setHex(0x7ca6c4);
          cableMat.emissive.setHex(0x38bdf8);
          cableMat.emissiveIntensity = 0.72;
          cabinGlass.emissiveIntensity = 1.15;
        } else if (lightingMode === 'dusk') {
          waterUniforms.uDeepColor.value.setHex(0x162b47);
          waterUniforms.uShallowColor.value.setHex(0x2e5872);
          waterUniforms.uSkyColor.value.setHex(0xe89c74);
          waterUniforms.uSunColor.value.setHex(0xffa95c);
          waterUniforms.uFoamColor.value.setHex(0xf3d4bd);
          cableMat.emissive.setHex(0xf59e0b);
          cableMat.emissiveIntensity = 0.42;
          cabinGlass.emissiveIntensity = 0.65;
        } else {
          waterUniforms.uDeepColor.value.setHex(0x0b4c63);
          waterUniforms.uShallowColor.value.setHex(0x1f8da4);
          waterUniforms.uSkyColor.value.setHex(0x9bd7f0);
          waterUniforms.uSunColor.value.setHex(0xfff5d6);
          waterUniforms.uFoamColor.value.setHex(0xdcf3fa);
          cableMat.emissive.setHex(0x38bdf8);
          cableMat.emissiveIntensity = 0.05;
          cabinGlass.emissiveIntensity = 0.08;
        }
      }
    }
  };
}

function createArchitecturalMaps(THREE) {
  if (typeof document === 'undefined') return { stuccoMap: null, stuccoBump: null, roofMap: null };
  // 256x256 Subtle Ashlar Plaster / Stone Masonry Texture + Bump Map
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efefef';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle horizontal stone/plaster courses
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, 256, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    ctx.fillRect(0, y, 256, 2);
    const offset = ((y / 32) % 2) * 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.055)';
      ctx.fillRect(x, y, 2, 32);
    }
  }
  // Fine plaster micro-grain
  for (let i = 0; i < 900; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(gx, gy, 2, 2);
  }
  const stuccoMap = new THREE.CanvasTexture(c);
  stuccoMap.wrapS = stuccoMap.wrapT = THREE.RepeatWrapping;
  stuccoMap.repeat.set(2, 2);
  if (THREE.SRGBColorSpace) stuccoMap.colorSpace = THREE.SRGBColorSpace;

  const stuccoBump = new THREE.CanvasTexture(c);
  stuccoBump.wrapS = stuccoBump.wrapT = THREE.RepeatWrapping;
  stuccoBump.repeat.set(2, 2);

  // 256x256 Mediterranean Terracotta / Slate Roof Tile Course Texture
  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#e8e8e8';
  rctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    rctx.fillStyle = 'rgba(0,0,0,0.16)';
    rctx.fillRect(0, y, 256, 3);
    rctx.fillStyle = 'rgba(255,255,255,0.08)';
    rctx.fillRect(0, y + 3, 256, 4);
    for (let x = ((y / 16) % 2) * 10; x < 256; x += 20) {
      rctx.fillStyle = 'rgba(0,0,0,0.10)';
      rctx.fillRect(x, y, 2, 16);
    }
  }
  const roofMap = new THREE.CanvasTexture(rc);
  roofMap.wrapS = roofMap.wrapT = THREE.RepeatWrapping;
  roofMap.repeat.set(3, 3);
  if (THREE.SRGBColorSpace) roofMap.colorSpace = THREE.SRGBColorSpace;

  return { stuccoMap, stuccoBump, roofMap };
}

function createBatches(THREE, root) {
  const chamfer = new THREE.Shape();
  const corner = 0.085;
  chamfer.moveTo(-0.5 + corner, -0.5);
  chamfer.lineTo(0.5 - corner, -0.5);
  chamfer.lineTo(0.5, -0.5 + corner);
  chamfer.lineTo(0.5, 0.5 - corner);
  chamfer.lineTo(0.5 - corner, 0.5);
  chamfer.lineTo(-0.5 + corner, 0.5);
  chamfer.lineTo(-0.5, 0.5 - corner);
  chamfer.lineTo(-0.5, -0.5 + corner);
  chamfer.closePath();
  const hippedRoofGeo = new THREE.ConeGeometry(0.7071, 1, 4);
  hippedRoofGeo.rotateY(Math.PI / 4);
  const geometries = {
    box: new THREE.BoxGeometry(),
    block: new THREE.ExtrudeGeometry(chamfer, { depth: 1, bevelEnabled: false })
      .rotateX(-Math.PI / 2).translate(0, -0.5, 0),
    roof: hippedRoofGeo,
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
    tree: new THREE.IcosahedronGeometry(0.5, 1)
  };
  const archTex = createArchitecturalMaps(THREE);
  const materials = {
    matte: new THREE.MeshStandardMaterial({ roughness: 0.89 }),
    facade: new THREE.MeshStandardMaterial({
      map: archTex.stuccoMap,
      bumpMap: archTex.stuccoBump,
      bumpScale: 0.06,
      roughness: 0.84
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: archTex.roofMap,
      bumpMap: archTex.roofMap,
      bumpScale: 0.09,
      roughness: 0.78
    }),
    glass: new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.22, emissive: 0x273333, emissiveIntensity: 0.08 })
  };
  const batches = new Map();

  function place(shape, material, x, y, z, width, height, depth, color, yaw = 0, shadow = false) {
    const key = `${shape}:${material}:${shadow}`;
    if (!batches.has(key)) batches.set(key, { shape, material, shadow, instances: [] });
    batches.get(key).instances.push({ x, y, z, width, height, depth, color, yaw });
  }

  function flush() {
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    for (const batch of batches.values()) {
      const mesh = new THREE.InstancedMesh(geometries[batch.shape], materials[batch.material], batch.instances.length);
      batch.instances.forEach((entry, index) => {
        transform.position.set(entry.x, entry.y, entry.z);
        transform.rotation.y = entry.yaw;
        transform.scale.set(entry.width, entry.height, entry.depth);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
        mesh.setColorAt(index, color.setHex(entry.color));
      });
      mesh.castShadow = batch.shadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }

  return {
    flush,
    materials,
    box(x, y, z, w, h, d, color, yaw = 0, shadow = false) {
      place('box', 'matte', x, y, z, w, h, d, color, yaw, shadow);
    },
    block(x, y, z, w, h, d, color) {
      place('block', 'facade', x, y, z, w, h, d, color, 0, true);
    },
    roof(x, y, z, w, h, d, color) {
      place('roof', 'roofTile', x, y, z, w, h, d, color, 0, true);
    },
    glass(x, y, z, w, h, d, color, yaw = 0) {
      place('box', 'glass', x, y, z, w, h, d, color, yaw);
    },
    cylinder(x, y, z, w, h, d, color) {
      place('cylinder', 'matte', x, y, z, w, h, d, color);
    },
    crown(x, y, z, w, h, d, color, yaw) {
      place('tree', 'matte', x, y, z, w, h, d, color, yaw, true);
    }
  };
}

function addSigns(THREE, group) {
  const signs = [
    { text: 'BİLİM MEYDANI', x: 10.8, z: 8.8, yaw: 0 },
    { text: 'GÖZLEMEVİ BULVARI', x: 63.0, z: -53.6, yaw: 0 },
    { text: 'BOĞAZ KIYI BULVARI', x: -16.0, z: 76.5, yaw: 0 },
    { text: 'ÜNİVERSİTE CADDESİ', x: 56.5, z: -45.8, yaw: 0 }
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return;
  signs.forEach(({ text }, index) => {
    const y = index * 64;
    context.fillStyle = '#374846';
    context.fillRect(0, y, 512, 63);
    context.strokeStyle = '#bdb092';
    context.lineWidth = 4;
    context.strokeRect(8, y + 8, 496, 46);
    context.fillStyle = '#fff4dc';
    context.font = '700 28px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, y + 32);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false });
  const poles = new THREE.MeshStandardMaterial({ color: COLORS.steel, roughness: 0.73 });
  const pole = new THREE.CylinderGeometry(0.045, 0.065, 2.1, 7);
  signs.forEach(({ x, z, yaw }, index) => {
    const geometry = new THREE.PlaneGeometry(2.3, 0.32);
    const uv = geometry.getAttribute('uv');
    const top = 1 - index / 4;
    for (let i = 0; i < uv.count; i++) uv.setY(i, top - 0.25 + uv.getY(i) * 0.25);
    const panel = new THREE.Mesh(geometry, material);
    panel.position.set(x, 2.15, z);
    panel.rotation.y = yaw;
    const support = new THREE.Mesh(pole, poles);
    support.position.set(x, 1.2, z);
    group.add(panel, support);
  });
}

export function buildUrbanCity(THREE, scene, {
  campusWidth = 38,
  campusDepth = 30,
  gradeX = 35,
  gradeZ = 26.5,
  hubSize = 20
} = {}) {
  const root = new THREE.Group();
  root.name = 'urban-city';
  root.add(buildGround(THREE));
  const straitCtrl = buildBosphorusWaterfrontAndBridge(THREE, root);
  scene.add(root);
  const parts = createBatches(THREE, root);
  const districtBlocks = [];

  function surface(x, z, width, depth, top, color, thickness = 0.072) {
    parts.box(x, top - thickness / 2, z, width, thickness, depth, color);
  }

  function tree(x, z, size = 1.0, narrow = false) {
    const seed = Math.abs(Math.sin(x * 12.9898 + z * 78.233));
    if (narrow) {
      // Tapered Mediterranean cypress silhouette made of 4 overlapping asymmetric vertical tufts
      parts.cylinder(x, GROUND_HEIGHT + 0.55 * size, z, 0.16 * size, 1.1 * size, 0.16 * size, COLORS.trunk);
      parts.crown(x, GROUND_HEIGHT + 1.45 * size, z, 0.92 * size, 1.45 * size, 0.88 * size, 0x3b5834, seed * 3);
      parts.crown(x + 0.08 * size, GROUND_HEIGHT + 2.25 * size, z - 0.05 * size, 0.72 * size, 1.35 * size, 0.7 * size, COLORS.treeDark, seed * 5);
      parts.crown(x - 0.05 * size, GROUND_HEIGHT + 3.05 * size, z + 0.04 * size, 0.46 * size, 1.15 * size, 0.46 * size, COLORS.treeLight, seed * 7);
    } else {
      // Lush multi-cluster broad-canopy plane/oak tree (eliminates lollipop balls!)
      const r = size * 1.45;
      parts.cylinder(x, GROUND_HEIGHT + 0.78 * size, z, 0.22 * size, 1.56 * size, 0.22 * size, COLORS.trunk);
      parts.crown(x, GROUND_HEIGHT + 1.92 * size, z, r * 1.12, size * 1.32, r * 1.04, 0x3f5e35, seed * 2);
      parts.crown(x + 0.62 * size, GROUND_HEIGHT + 1.78 * size, z + 0.34 * size, r * 0.84, size * 1.06, r * 0.82, COLORS.treeDark, seed * 4);
      parts.crown(x - 0.58 * size, GROUND_HEIGHT + 1.84 * size, z - 0.36 * size, r * 0.82, size * 1.08, r * 0.84, COLORS.treeDark, seed * 6);
      parts.crown(x + 0.12 * size, GROUND_HEIGHT + 2.42 * size, z - 0.18 * size, r * 0.78, size * 0.98, r * 0.76, COLORS.treeLight, seed * 8);
    }
  }

  function street(from, to, cross, { vertical = false, lanes = 3.8, cycleway = false } = {}) {
    const length = to - from;
    const mid = (from + to) / 2;
    const sidewalk = cycleway ? 6.65 : 5.42;
    if (vertical) {
      surface(cross, mid, sidewalk, length, PAVEMENT_HEIGHT, COLORS.sidewalk);
      surface(cross, mid, lanes, length, STREET_HEIGHT, COLORS.asphalt, 0.06);
    } else {
      surface(mid, cross, length, sidewalk, PAVEMENT_HEIGHT - 0.003, COLORS.sidewalk);
      surface(mid, cross, length, lanes, STREET_HEIGHT - 0.003, COLORS.asphalt, 0.06);
    }
    // Local asphalt is inset into the sidewalk slab so curb lines have visible faces.
    // Overlay the shoulder from each curb outward, leaving every lane clear above it.
    for (const side of [-1, 1]) {
      const edge = cross + side * (lanes + sidewalk) / 4;
      const shoulder = (sidewalk - lanes) / 2;
      if (vertical) {
        surface(edge, mid, shoulder, length, PAVEMENT_HEIGHT + 0.001, COLORS.curb);
        if (cycleway && side > 0) surface(edge, mid, shoulder * 0.7, length - 0.85, PAVEMENT_HEIGHT + 0.007, COLORS.cycle);
      } else {
        surface(mid, edge, length, shoulder, PAVEMENT_HEIGHT + 0.001, COLORS.curb);
        if (cycleway && side > 0) surface(mid, edge, length - 0.85, shoulder * 0.7, PAVEMENT_HEIGHT + 0.007, COLORS.cycle);
      }
    }
    for (let marker = from + 2.8; marker < to - 1.6; marker += 4.25) {
      if (vertical) surface(cross, marker, 0.068, 1.68, STREET_HEIGHT + 0.004, COLORS.lane, 0.01);
      else surface(marker, cross, 1.68, 0.068, STREET_HEIGHT + 0.003, COLORS.lane, 0.01);
    }
  }

  function crossing(x, z, vertical = false, width = 3.8) {
    for (let offset = -width / 2 + 0.27; offset <= width / 2 - 0.2; offset += 0.48) {
      if (vertical) surface(x + offset, z, 0.23, 1.04, PAVEMENT_HEIGHT + 0.009, COLORS.lane, 0.01);
      else surface(x, z + offset, 1.04, 0.23, PAVEMENT_HEIGHT + 0.009, COLORS.lane, 0.01);
    }
  }

  const campusInnerX = gradeX - campusWidth / 2;
  const campusOuterX = gradeX + campusWidth / 2;
  const campusInnerZ = gradeZ - campusDepth / 2;
  const campusOuterZ = gradeZ + campusDepth / 2;

  for (const side of [-1, 1]) {
    street(-campusInnerX - 0.3, campusInnerX + 0.3, side * gradeZ);
    street(-campusInnerZ - 0.3, campusInnerZ + 0.3, side * gradeX, { vertical: true });
    street(-109, 109, side * 50.5, { lanes: 4.4, cycleway: true });
    street(-81, 81, side * 59, { vertical: true, lanes: 4.4, cycleway: true });

    crossing(side * (campusInnerX - 1.3), -gradeZ);
    crossing(side * (campusInnerX - 1.3), gradeZ);
    crossing(side * gradeX, 0, true);
    for (const northSouth of [-1, 1]) {
      const z = northSouth * gradeZ;
      if (side < 0) street(-109, -campusOuterX, z);
      else street(campusOuterX, 109, z);
      if (northSouth < 0) street(-81, -campusOuterZ, side * gradeX, { vertical: true });
      else street(campusOuterZ, 81, side * gradeX, { vertical: true });
      crossing(side * 59, northSouth * 47.5, true, 4.4);
      crossing(side * 55.9, northSouth * 50.5, false, 4.4);
    }
  }

  // Central civic walks link grades, the transport and structures forecourts, and the repair workshop.
  const hubEdge = hubSize / 2;
  const plazaEnd = gradeX - 2.65;
  const walkLength = plazaEnd - hubEdge;
  for (const side of [-1, 1]) {
    surface(side * (hubEdge + walkLength / 2), 0, walkLength + 0.35, 5.65, 0.308, COLORS.promenade);
    surface(side * ((plazaEnd + hubEdge) / 2), 0, walkLength, 0.7, 0.311, COLORS.path, 0.025);
    surface(side * (gradeX + 2.55), 0, 0.75, 5.65, 0.31, COLORS.promenade);
    for (const row of [-1, 1]) {
      for (const position of [hubEdge + 4.0, plazaEnd - 3.9]) {
        const x = side * position;
        const z = row * 3.95;
        surface(x, z, 1.85, 1.45, 0.296, COLORS.park);
        tree(x, z, 0.86, true);
        parts.box(x, 0.58, z - row * 0.7, 1.26, 0.11, 0.36, COLORS.timber);
        parts.box(x - 0.48, 0.43, z - row * 0.7, 0.09, 0.28, 0.3, COLORS.steel);
        parts.box(x + 0.48, 0.43, z - row * 0.7, 0.09, 0.28, 0.3, COLORS.steel);
      }
    }
  }
  // Open central civic promenades & lush pocket parks (all shared campuses now sit cleanly on the outer perimeter!)
  surface(0, -(hubEdge + gradeZ - 3) / 2, 4.6, gradeZ - hubEdge - 3.0, 0.307, COLORS.promenade);
  crossing(0, -gradeZ);
  street(-47.5, -29.5, 0, { vertical: true, lanes: 4.2 });
  // South bridge boulevard from Bilim Meydanı straight down to Boğaz Asma Köprüsü
  surface(0, (hubEdge + gradeZ - 3) / 2, 4.6, gradeZ - hubEdge - 3.0, 0.307, COLORS.promenade);
  crossing(0, gradeZ);
  street(29.5, 79.5, 0, { vertical: true, lanes: 4.2 });
  // Open east & west promenades extending from inner ring (x = ±35) straight to outer tramway boulevard (x = ±59)
  for (const side of [-1, 1]) {
    surface(side * 46.8, 0, 19.6, 5.4, 0.308, COLORS.promenade);
    surface(side * 46.8, 0, 19.0, 0.7, 0.311, COLORS.path, 0.025);
    // Green pocket parks flanking the open north, south, east & west central corridors
    surface(side * 9.6, -38.5, 11.2, 14.5, 0.245, COLORS.park);
    tree(side * 9.8, -34.8, 1.04);
    tree(side * 9.2, -42.2, 0.92, true);
    surface(side * 9.6, 38.5, 11.2, 14.5, 0.245, COLORS.park);
    tree(side * 9.8, 34.8, 1.05);
    tree(side * 9.2, 42.2, 0.92, true);
    for (const row of [-1, 1]) {
      surface(side * 46.2, row * 6.5, 14.5, 5.2, 0.245, COLORS.park);
      tree(side * 42.4, row * 6.6, 0.98);
      tree(side * 50.0, row * 6.4, 0.88, true);
    }
  }
  // Short paved connector spurs & crosswalks from outer boulevards (z = ±50.5, x = ±59) to all outer thematic campuses
  surface(-76, -54.5, 5.2, 4.5, 0.308, COLORS.promenade);
  surface(0, -54.5, 5.2, 4.5, 0.308, COLORS.promenade);
  surface(76, -54.5, 5.2, 4.5, 0.308, COLORS.promenade);
  surface(76, 54.5, 5.2, 4.5, 0.308, COLORS.promenade);
  surface(-76, 54.5, 5.2, 4.5, 0.308, COLORS.promenade);
  surface(-63.2, -38, 4.6, 5.2, 0.308, COLORS.promenade);
  surface(63.2, -38, 4.6, 5.2, 0.308, COLORS.promenade);
  crossing(-76, -50.5, false, 4.4);
  crossing(0, -50.5, false, 4.4);
  crossing(76, -50.5, false, 4.4);
  crossing(76, 50.5, false, 4.4);
  crossing(-76, 50.5, false, 4.4);
  crossing(-59, -38, true, 4.4);
  crossing(59, -38, true, 4.4);
  for (const side of [-1, 1]) {
    surface(side * 11, -15.9, 6.5, 6.4, 0.24, COLORS.park);
    surface(side * 11, 15.9, 6.5, 6.4, 0.24, COLORS.park);
    for (const z of [-17.7, 17.7]) {
      tree(side * 12.2, z, 1.18);
      tree(side * 10, z + 1.6, 0.73, true);
    }
  }

  // Low-rise ordinary buildings sit in real parcels, backed by courtyards with space to walk through.
  function building(x, z, width, depth, floors, paletteIndex, frontage = 1) {
    const colors = FACADES[paletteIndex % FACADES.length];
    const floorHeight = 1.5;
    const base = 0.32;
    const height = 1.55 + floors * floorHeight;
    const top = base + height;
    districtBlocks.push({ x, z, width, depth, height: top });
    // Subtle dark architectural contact shadow halo at ground junction (zero extra shadow-map cost)
    parts.box(x, base - 0.008, z, width + 0.55, 0.025, depth + 0.55, 0x3b4245);
    parts.block(x, base + height / 2, z, width, height, depth, colors.wall);
    parts.block(x, base + 0.14, z, width + 0.18, 0.28, depth + 0.18, colors.stone);
    parts.block(x, base + 1.62, z, width + 0.22, 0.16, depth + 0.22, colors.stone);
    // Projecting eaves cornice
    parts.block(x, top + 0.06, z, width + 0.36, 0.22, depth + 0.36, colors.stone);
    // Authentic Mediterranean / Istanbul pitched hipped tile roofs + brick chimneys on ~75% of buildings
    const pitched = paletteIndex % 4 !== 3;
    if (pitched) {
      const roofH = Math.min(2.6, Math.max(1.45, Math.min(width, depth) * 0.22));
      const tileColors = [0xa4543d, 0x924a37, 0x526069, 0xb25f45, 0x4b5861];
      const roofCol = tileColors[paletteIndex % tileColors.length];
      parts.roof(x, top + 0.16 + roofH * 0.5, z, width + 0.45, roofH, depth + 0.45, roofCol);
      // Brick chimney rising beside the ridge
      parts.box(x + width * 0.22, top + roofH * 0.72, z - depth * 0.14, 0.58, 1.1, 0.58, 0x8f4f3c, 0, true);
      parts.box(x + width * 0.22, top + roofH * 0.72 + 0.58, z - depth * 0.14, 0.72, 0.1, 0.72, colors.stone);
    } else {
      parts.block(x, top + 0.22, z, width - 0.65, 0.22, depth - 0.65, colors.roof);
      // Modern terrace pergola + rooftop solar array
      parts.box(x + width * 0.15, top + 0.46, z - depth * 0.16, width * 0.24, 0.42, depth * 0.24, colors.roof);
      parts.glass(x - width * 0.2, top + 0.38, z + depth * 0.1, width * 0.32, 0.08, depth * 0.26, 0x1e3a5f);
    }

    for (const wall of [-1, 1]) {
      const façadeZ = z + wall * depth / 2;
      const spans = Math.max(3, Math.round((width - 2.3) / 1.37));
      for (let column = 0; column < spans; column++) {
        const wx = x + ((column + 0.5) / spans - 0.5) * width * 0.76;
        for (let floor = 0; floor < floors; floor++) {
          const wy = base + 2.28 + floor * floorHeight;
          const glazing = (column + floor * 3 + paletteIndex) % 7 === 0 ? COLORS.litGlass : COLORS.glass;
          parts.box(wx, wy, façadeZ + wall * 0.012, 0.72, 1.06, 0.08, colors.stone);
          parts.glass(wx, wy, façadeZ + wall * 0.064, 0.54, 0.84, 0.045, glazing);
          // Crisp vertical + horizontal window mullions
          parts.box(wx, wy, façadeZ + wall * 0.092, 0.036, 0.84, 0.025, colors.stone);
          parts.box(wx, wy + 0.08, façadeZ + wall * 0.092, 0.54, 0.036, 0.025, colors.stone);
          parts.box(wx, wy - 0.48, façadeZ + wall * 0.12, 0.82, 0.09, 0.2, colors.stone);

          // Projecting French/Istanbul balcony with wrought-iron railing & flower box on select front bays!
          if (wall === frontage && floor > 0 && (column + floor) % 2 === 1) {
            parts.box(wx, wy - 0.54, façadeZ + wall * 0.36, 1.06, 0.09, 0.62, colors.stone);
            parts.box(wx, wy - 0.16, façadeZ + wall * 0.64, 1.04, 0.045, 0.045, COLORS.steel);
            parts.box(wx - 0.5, wy - 0.35, façadeZ + wall * 0.36, 0.04, 0.38, 0.6, COLORS.steel);
            parts.box(wx + 0.5, wy - 0.35, façadeZ + wall * 0.36, 0.04, 0.38, 0.6, COLORS.steel);
            parts.box(wx, wy - 0.38, façadeZ + wall * 0.62, 0.48, 0.14, 0.14, 0x9e533e);
            parts.box(wx, wy - 0.28, façadeZ + wall * 0.62, 0.44, 0.1, 0.14, COLORS.treeLight);
          }
        }
      }
      if (wall === frontage) {
        const shops = width > 10 ? 3 : 2;
        for (let shop = 0; shop < shops; shop++) {
          const sx = x + ((shop + 0.5) / shops - 0.5) * width * 0.75;
          const sw = Math.min(2.0, width * 0.53 / shops);
          parts.glass(sx, base + 0.72, façadeZ + wall * 0.059, sw, 1.18, 0.13, shop % 2 ? COLORS.glass : COLORS.litGlass);
          parts.box(sx, base + 1.43, façadeZ + wall * 0.3, sw + 0.35, 0.12, 0.62, colors.awning);
          parts.box(sx, base + 0.72, façadeZ + wall * 0.135, 0.044, 1.17, 0.03, COLORS.steel);
        }
      }
    }
    for (const wall of [-1, 1]) {
      for (let column = 0; column < 3; column++) {
        const wz = z + (column - 1) * depth * 0.22;
        for (let floor = 0; floor < floors; floor++) {
          const wy = base + 2.28 + floor * floorHeight;
          parts.glass(x + wall * (width / 2 + 0.027), wy, wz, 0.058, 0.78, 0.54, COLORS.glass);
          parts.box(x + wall * (width / 2 + 0.1), wy - 0.44, wz, 0.18, 0.08, 0.72, colors.stone);
        }
      }
    }
  }

  const parcels = [
    [-99, -63, 13, 9, 3, 0], [-46, -63, 12, 9, 2, 2], [-23, -64, 14, 12, 3, 3],
    [22, -63, 14, 11, 3, 4], [45, -62, 12, 9, 2, 1], [98, -64, 13, 12, 4, 0],
    [-92, -37, 14, 8, 3, 4], [93, -38, 14, 9, 3, 2],
    [-98, -17, 12, 9, 3, 2], [98, -18, 12, 9, 2, 3], [-97, 13, 13, 9, 2, 4], [97, 12, 12, 9, 2, 1],
    [-73, 37, 11, 10, 2, 3], [73, 37, 11, 10, 2, 3], [92, 38, 13, 10, 3, 4],
    [-98, 62, 13, 11, 2, 1], [-46, 61, 12, 8, 2, 3],
    [22, 62, 14, 10, 1, 0], [97, 64, 14, 11, 2, 0]
  ];
  // Paved boulevard connectors for Vapur İskelesi (-24, 72) and Akustik Amfi (40, 70)
  surface(-24, 59.0, 5.2, 12.0, 0.308, COLORS.promenade);
  surface(40, 58.0, 5.2, 10.0, 0.308, COLORS.promenade);
  crossing(-24, 50.5, false, 4.4);
  crossing(40, 50.5, false, 4.4);

  parcels.forEach(([x, z, width, depth, floors, palette], index) => {
    const face = z < 0 ? 1 : -1;
    surface(x, z + face * 0.55, width + 4.4, depth + 5.3, 0.3, COLORS.sidewalk);
    building(x, z, width, depth, floors, palette, face);
    const courtyardZ = z - face * (depth / 2 + 2.2);
    surface(x, courtyardZ, width - 1.4, 2.25, 0.276, COLORS.park);
    tree(x - width * 0.34, courtyardZ, 0.9 + index % 4 * 0.11);
    tree(x + width * 0.32, courtyardZ, 0.88 + index % 3 * 0.13, index % 3 === 0);
  });

  for (const line of [-1, 1]) {
    for (const x of [-86, -69, -49, -29, -11, 11, 29, 49, 69, 86]) {
      tree(x, line * 46.6, 0.86 + (Math.abs(x) % 4) * 0.09);
    }
  }
  // Split southern park symmetrically flanking the bridge boulevard (x = 0)
  for (const side of [-1, 1]) {
    surface(side * 10.5, 63, 11.5, 16, 0.245, COLORS.park);
    for (const z of [58.2, 67.8]) tree(side * 9.8, z, 1.05);
  }
  for (const coords of [[-111, -53], [-111, 54], [112, -54], [112, 53], [-82, -77], [79, -77]]) {
    const [x, z] = coords;
    for (let i = 0; i < 5; i++) tree(x + i * 1.35, z + Math.sin(i * 0.7) * 4.1, 1.18 - i * 0.07);
  }

  parts.flush();
  if (typeof document !== 'undefined') addSigns(THREE, root);

  let lastGlassMode = '';
  return {
    districtBlocks,
    ferry: straitCtrl.ferry,
    update(dt, elapsed, lightingMode = 'day') {
      straitCtrl.update(dt, elapsed, lightingMode);
      if (lightingMode !== lastGlassMode) {
        lastGlassMode = lightingMode;
        if (lightingMode === 'night') {
          parts.materials.glass.emissive.setHex(0xd99b43);
          parts.materials.glass.emissiveIntensity = 0.62;
        } else if (lightingMode === 'dusk') {
          parts.materials.glass.emissive.setHex(0xc4823a);
          parts.materials.glass.emissiveIntensity = 0.34;
        } else {
          parts.materials.glass.emissive.setHex(0x273333);
          parts.materials.glass.emissiveIntensity = 0.08;
        }
      }
    },
    isWalkable(x, z, eyeHeight = 2.15) {
      const clearance = 0.32;
      return !districtBlocks.some((block) =>
        eyeHeight < block.height + 1.4 &&
        Math.abs(x - block.x) < block.width / 2 + clearance &&
        Math.abs(z - block.z) < block.depth / 2 + clearance
      );
    }
  };
}
