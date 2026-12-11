import { mergeStaticSubtree } from './perf_optimizer.js';

/**
 * TYMM FİZİK ŞEHRİ — Living Metropolis Expansion Module
 * Adds:
 * 1. Elevated Glass-Steel Electric Monorail Network (viaduct, 4 stations, 2 articulated 3-car trains)
 * 2. Living Campus Pedestrians (32 animated students) & Cyclists (8 campus riders)
 * 3. 4 Machine-Skill + Anatomy Campus Physics Monuments with Field Discovery Quests
 * 4. Dynamic Weather & Atmosphere Engine (Açık / Yağmur / Sisli / Rüzgarlı + lightning + wet asphalt)
 * 5. Live 3D Physics Vector & Telemetry Overlay Layer (Buoyancy F_k, Velocity v, Centripetal a_m, Power kW)
 * 6. Interior Laboratory Dioramas + Faculty Building Cutaway Support
 */

export const MONORAIL_LOOP = {
  halfX: 73.6,
  halfZ: 63.5,
  cornerR: 6.4,
  deckY: 0.34
};

export const FIELD_MONUMENTS = [
  {
    id: 'archimedes_basin',
    grade: 9,
    cityId: 'grade9',
    localPos: [3.2, 0.3, 8.6],
    title: 'Arşimet Kaldırma Havuzu & Hidrolik Vinç',
    badge: '9. SINIF · AKIŞKANLAR',
    simCode: 'FİZ.9.3.4',
    fallbackCode: 'FİZ.9.3.1',
    question: 'Hidrolik vinç pirinç küpü havuza tamamen daldırdığında kaldırma kuvveti hangi niceliğe bağlıdır?',
    options: [
      'Yalnızca küpün kütlesine',
      'Küpün batan hacmine, sıvının özkütlesine ve yer çekimine (V·d·g)',
      'Havuzdaki toplam su miktarına'
    ],
    correct: 1,
    explanation: 'Arşimet İlkesine göre kaldırma kuvveti F_k = V_batan · d_sıvı · g formülüyle yer değiştiren sıvının ağırlığına eşittir.'
  },
  {
    id: 'wave_flume_dynamo',
    grade: 10,
    cityId: 'grade10',
    localPos: [-3.6, 0.3, 8.6],
    title: 'Kıyı Dalga Havuzu & Mıknatıslı Dinamo',
    badge: '10. SINIF · DALGA & ENERJİ',
    simCode: 'FİZ.10.4.1',
    fallbackCode: 'FİZ.10.3.1',
    question: 'Dalga havuzunda kaynağın frekansı artırıldığında derinliği sabit su ortamında dalga boyu nasıl değişir?',
    options: [
      'Hız sabit kaldığı için dalga boyu (λ = v / f) küçülür',
      'Dalga boyu iki katına çıkar',
      'Su dalgasının yayılma hızı artar'
    ],
    correct: 0,
    explanation: 'Derinlik sabitken su dalgasının yayılma hızı (v) değişmez; v = λ · f bağıntısına göre frekans arttıkça dalga boyu küçülür.'
  },
  {
    id: 'prism_bridge',
    grade: 11,
    cityId: 'grade11',
    localPos: [3.6, 0.3, -8.8],
    title: 'Lazer Optik Prizma Köprüsü',
    badge: '11. SINIF · OPTİK',
    simCode: 'FİZ.11.3.4',
    fallbackCode: 'FİZ.11.3.6',
    question: 'Beyaz ışık cam prizmadan geçerken renklerine ayrıldığında hangi renk normalden en fazla sapar?',
    options: [
      'Kırmızı ışık',
      'Yeşil ışık',
      'Mor ışık (kırıcılık indisi en büyük)'
    ],
    correct: 2,
    explanation: 'Camın kırıcılık indisi dalga boyu kısaldıkça artar; bu nedenle en kısa dalga boylu mor ışık en fazla kırılır.'
  },
  {
    id: 'foucault_tower',
    grade: 12,
    cityId: 'grade12',
    localPos: [-3.4, 0.3, 8.8],
    title: 'Foucault Sarkacı & Harmonik Kule',
    badge: '12. SINIF · HARMONİK HAREKET',
    simCode: 'FİZ.12.2.1',
    fallbackCode: 'FİZ.12.1.1',
    question: 'Basit bir sarkacın salınım periyodu T = 2π√(L/g) bağıntısına göre ucundaki pirinç kütle 2 katına çıkarılırsa ne olur?',
    options: [
      'Periyot iki katına çıkar',
      'Periyot değişmez; yalnızca ip boyuna (L) ve yer çekimine (g) bağlıdır',
      'Periyot yarıya iner'
    ],
    correct: 1,
    explanation: 'Küçük açılı salınımlarda basit sarkacın periyodu asılan cismin kütlesinden bağımsızdır.'
  }
];

function sampleLoop(s, halfX, halfZ, cornerR) {
  const straightX = Math.max(0.1, 2 * (halfX - cornerR));
  const straightZ = Math.max(0.1, 2 * (halfZ - cornerR));
  const arcLen = 0.5 * Math.PI * cornerR;
  const totalLen = 2 * straightX + 2 * straightZ + 4 * arcLen;
  let d = ((s % totalLen) + totalLen) % totalLen;

  if (d < straightX) return { x: -(halfX - cornerR) + d, z: -halfZ, tx: 1, tz: 0, curvature: 0, totalLen };
  d -= straightX;
  if (d < arcLen) {
    const a = -Math.PI / 2 + d / cornerR;
    return { x: (halfX - cornerR) + Math.cos(a) * cornerR, z: -(halfZ - cornerR) + Math.sin(a) * cornerR, tx: -Math.sin(a), tz: Math.cos(a), curvature: 1 / cornerR, totalLen };
  }
  d -= arcLen;
  if (d < straightZ) return { x: halfX, z: -(halfZ - cornerR) + d, tx: 0, tz: 1, curvature: 0, totalLen };
  d -= straightZ;
  if (d < arcLen) {
    const a = d / cornerR;
    return { x: (halfX - cornerR) + Math.cos(a) * cornerR, z: (halfZ - cornerR) + Math.sin(a) * cornerR, tx: -Math.sin(a), tz: Math.cos(a), curvature: 1 / cornerR, totalLen };
  }
  d -= arcLen;
  if (d < straightX) return { x: (halfX - cornerR) - d, z: halfZ, tx: -1, tz: 0, curvature: 0, totalLen };
  d -= straightX;
  if (d < arcLen) {
    const a = Math.PI / 2 + d / cornerR;
    return { x: -(halfX - cornerR) + Math.cos(a) * cornerR, z: (halfZ - cornerR) + Math.sin(a) * cornerR, tx: -Math.sin(a), tz: Math.cos(a), curvature: 1 / cornerR, totalLen };
  }
  d -= arcLen;
  if (d < straightZ) return { x: -halfX, z: (halfZ - cornerR) - d, tx: 0, tz: -1, curvature: 0, totalLen };
  d -= straightZ;
  const a = Math.PI + d / cornerR;
  return { x: -(halfX - cornerR) + Math.cos(a) * cornerR, z: -(halfZ - cornerR) + Math.sin(a) * cornerR, tx: -Math.sin(a), tz: Math.cos(a), curvature: 1 / cornerR, totalLen };
}

/**
 * 1. Ground-Level Street Tramway / City Train Network + 2 Articulated 3-Car Electric Trams
 *    Runs flush along the outer ring boulevard (no elevated viaduct or pillars obstructing the city center!)
 */
export function buildCampusMonorail(THREE, scene, archMats) {
  const { halfX, halfZ, cornerR, deckY } = MONORAIL_LOOP;
  const root = new THREE.Group();
  root.name = 'city-ground-tramway';
  const ref = sampleLoop(0, halfX, halfZ, cornerR);
  const totalLen = ref.totalLen;

  // Flush twin steel tram rails embedded right into the boulevard asphalt + instanced sleepers
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, metalness: 0.1 });
  const shelterFrameMat = archMats.darkConcrete || new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const shelterDeckMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.8 });
  const glassCanopyMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, clearcoat: 0.9 })
    : new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, transparent: true, opacity: 0.42 });

  const railSamples = 200;
  for (const offset of [-0.46, 0.46]) {
    const pts = [];
    for (let i = 0; i < railSamples; i++) {
      const pt = sampleLoop((i / railSamples) * totalLen, halfX, halfZ, cornerR);
      // Right normal to tangent (tx, tz) is (tz, -tx)
      const nx = pt.tz;
      const nz = -pt.tx;
      pts.push(new THREE.Vector3(pt.x + nx * offset, deckY + 0.015, pt.z + nz * offset));
    }
    const railCurve = new THREE.CatmullRomCurve3(pts, true);
    const railGeo = new THREE.TubeGeometry(railCurve, 260, 0.045, 5, true);
    const railMesh = new THREE.Mesh(railGeo, railSteelMat);
    railMesh.receiveShadow = true;
    root.add(railMesh);
  }

  // Instanced flush ballast sleepers spaced evenly along the ground track (1 draw call!)
  const sleeperCount = Math.floor(totalLen / 1.45);
  const sleeperGeo = new THREE.BoxGeometry(1.32, 0.03, 0.22);
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    const pt = sampleLoop((i / sleeperCount) * totalLen, halfX, halfZ, cornerR);
    dummy.position.set(pt.x, deckY - 0.005, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.tx, pt.tz), 0);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i, dummy.matrix);
  }
  sleeperInst.receiveShadow = true;
  root.add(sleeperInst);

  // 4 Sleek Ground-Level Tramway Shelters along the inner boulevard curb (West, East, North, South)
  const stationPositions = [
    { x: -halfX + 2.85, z: 0, rot: 0, accent: 0x10b981 },
    { x: halfX - 2.85, z: 0, rot: Math.PI, accent: 0xd97706 },
    { x: 0, z: -halfZ + 3.05, rot: Math.PI / 2, accent: 0x0ea5e9 },
    { x: 0, z: halfZ - 3.05, rot: -Math.PI / 2, accent: 0x059669 }
  ];
  for (const st of stationPositions) {
    const sGrp = new THREE.Group();
    const plat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 5.4), shelterDeckMat);
    plat.position.y = deckY + 0.06;
    plat.receiveShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 4.6), glassCanopyMat);
    canopy.position.y = deckY + 2.22;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.1, 0.14),
      new THREE.MeshStandardMaterial({ color: st.accent, emissive: st.accent, emissiveIntensity: 0.72, roughness: 0.25 })
    );
    strip.position.set(0, deckY + 2.22, 2.32);
    const stripBack = strip.clone();
    stripBack.position.z = -2.32;
    for (const sz of [-1.85, 0, 1.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.05, 8), shelterFrameMat);
      post.position.set(0.55, deckY + 1.18, sz);
      sGrp.add(post);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 2.6), archMats.warmTimber || shelterDeckMat);
    bench.position.set(0.28, deckY + 0.35, 0);
    sGrp.add(plat, canopy, strip, stripBack, bench);
    sGrp.position.set(st.x, 0, st.z);
    sGrp.rotation.y = st.rot;
    root.add(sGrp);
  }

  // 2 Articulated 3-Car Sleek Ground-Level Electric City Trams!
  const trains = [];
  const trainConfigs = [
    { startS: 12.0, dir: 1, accent: 0x0ea5e9, name: 'FİZ-Tramvay 01' },
    { startS: totalLen * 0.5 + 12.0, dir: 1, accent: 0xf59e0b, name: 'FİZ-Tramvay 02' }
  ];

  const hullMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: 0.14, metalness: 0.28, clearcoat: 0.95, clearcoatRoughness: 0.08 })
    : new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.18, metalness: 0.3 });
  const winMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0x0b1f33, roughness: 0.05, metalness: 0.88, clearcoat: 1.0, emissive: 0x1e40af, emissiveIntensity: 0.22 })
    : new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.08, metalness: 0.85 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
  const roofUnitMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.36, metalness: 0.68 });
  const headLedMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tailLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Sculpted chamfered/rounded aerodynamic cross-section for sleek low-floor city streetcar coaches
  const bodyLen = 2.95;
  const coachShape = new THREE.Shape();
  coachShape.moveTo(-0.56, 0.14);
  coachShape.lineTo(0.56, 0.14);
  coachShape.quadraticCurveTo(0.61, 0.56, 0.52, 1.06);
  coachShape.quadraticCurveTo(0.45, 1.24, 0.0, 1.26);
  coachShape.quadraticCurveTo(-0.45, 1.24, -0.52, 1.06);
  coachShape.quadraticCurveTo(-0.61, 0.56, -0.56, 0.14);
  const coachGeo = new THREE.ExtrudeGeometry(coachShape, {
    depth: bodyLen,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 3
  });
  coachGeo.translate(0, 0, -bodyLen * 0.5);

  for (const cfg of trainConfigs) {
    const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, emissive: cfg.accent, emissiveIntensity: 0.42, roughness: 0.22, metalness: 0.45 });
    const cars = [];
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(coachGeo, hullMat);
      body.castShadow = true;
      body.receiveShadow = true;
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, bodyLen - 0.08), skirtMat);
      skirt.position.y = 0.12;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.44, bodyLen - 0.18), winMat);
      winBand.position.y = 0.78;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.09, bodyLen + 0.04), accentMat);
      stripe.position.y = 0.44;
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 1.28), roofUnitMat);
      hvac.position.y = 1.32;
      car.add(body, skirt, winBand, stripe, hvac);

      // Subtle low-profile roof pantograph on middle coach
      if (c === 1) {
        const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.55), skirtMat);
        pantoBase.position.y = 1.40;
        const pantoArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), railSteelMat);
        pantoArm.position.set(0, 1.62, -0.06);
        pantoArm.rotation.x = 0.35;
        const pantoBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.08), railSteelMat);
        pantoBar.position.set(0, 1.84, 0.02);
        car.add(pantoBase, pantoArm, pantoBar);
      }

      if (c < 2) {
        const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.38), skirtMat);
        bellows.position.set(0, 0.68, -bodyLen * 0.5 - 0.16);
        car.add(bellows);
      }

      if (c === 0 || c === 2) {
        const noseDir = c === 0 ? 1 : -1;
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.57, 16, 12), hullMat);
        nose.scale.set(1.02, 0.96, 1.42);
        nose.position.set(0, 0.66, noseDir * (bodyLen * 0.5 + 0.04));
        const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), winMat);
        cockpit.scale.set(0.98, 0.6, 1.16);
        cockpit.position.set(0, 0.86, noseDir * (bodyLen * 0.5 + 0.22));
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.12), c === 0 ? headLedMat : tailLedMat);
        led.position.set(0, 0.46, noseDir * (bodyLen * 0.5 + 0.74));
        car.add(nose, cockpit, led);
      }
      car.userData.followTarget = { kind: 'monorail', label: cfg.name };
      root.add(car);
      cars.push(car);
    }
    trains.push({
      name: cfg.name,
      s: cfg.startS,
      dir: cfg.dir,
      maxSpeed: 9.2,
      cars,
      leadCar: cars[0],
      speed: 9.2,
      curvature: 0
    });
  }

  scene.add(root);

  function update(dt) {
    const carGap = 3.24;
    for (const tr of trains) {
      const cur = sampleLoop(tr.s, halfX, halfZ, cornerR);
      const spd = tr.maxSpeed / (1 + 1.8 * cur.curvature);
      tr.speed = spd;
      tr.curvature = cur.curvature;
      tr.s = ((tr.s + dt * spd * tr.dir) % totalLen + totalLen) % totalLen;

      for (let i = 0; i < tr.cars.length; i++) {
        const sCar = ((tr.s - i * carGap * tr.dir) % totalLen + totalLen) % totalLen;
        const pt = sampleLoop(sCar, halfX, halfZ, cornerR);
        const car = tr.cars[i];
        car.position.set(pt.x, deckY + 0.05, pt.z);
        car.rotation.y = Math.atan2(pt.tx * tr.dir, pt.tz * tr.dir);
      }
    }
  }

  return { group: root, trains, update, totalLen };
}

/**
 * 2. Living Campus Pedestrians (32 articulated students with hair, arms, shoes & backpacks)
 *    & Detailed Campus Cyclists (8 diamond-frame bikes with helmeted pedaling riders)
 */
export function buildCampusLife(THREE, scene, gradeCities) {
  const root = new THREE.Group();
  const walkers = [];
  const cyclists = [];

  const jacketColors = [0x0ea5e9, 0xf59e0b, 0x10b981, 0x6366f1, 0xe11d48, 0x334155, 0xe2e8f0, 0x8b5cf6];
  const pantColors = [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x57534e];
  const skinColors = [0xf2c69c, 0xe5b182, 0xc98b5b, 0xf7d6b5];
  const hairColors = [0x1c1917, 0x451a03, 0x78350f, 0x292524, 0x92400e];
  const bagColors = [0xd97706, 0x0f766e, 0x475569, 0xbe123c];

  const jacketMats = jacketColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }));
  const pantMats = pantColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }));
  const skinMats = skinColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
  // Stylized expressive face textures (eyes, eyebrows, gentle smile) mapped onto pedestrian heads!
  const faceMats = skinColors.map((hex) => {
    if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 });
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 128;
    const fctx = fc.getContext('2d');
    fctx.fillStyle = '#' + hex.toString(16).padStart(6, '0');
    fctx.fillRect(0, 0, 256, 128);
    // Front (+Z) on Three.js SphereGeometry is at u = 0.75 (x = 192)
    const cx = 192;
    // Soft rosy cheeks
    fctx.fillStyle = 'rgba(220, 105, 95, 0.22)';
    fctx.beginPath(); fctx.ellipse(cx - 18, 72, 8, 5, 0, 0, Math.PI * 2); fctx.fill();
    fctx.beginPath(); fctx.ellipse(cx + 18, 72, 8, 5, 0, 0, Math.PI * 2); fctx.fill();
    // Expressive dark eyes + white catchlights
    fctx.fillStyle = '#1e1b18';
    fctx.beginPath(); fctx.arc(cx - 12, 60, 4.2, 0, Math.PI * 2); fctx.fill();
    fctx.beginPath(); fctx.arc(cx + 12, 60, 4.2, 0, Math.PI * 2); fctx.fill();
    fctx.fillStyle = '#ffffff';
    fctx.beginPath(); fctx.arc(cx - 10.8, 58.6, 1.4, 0, Math.PI * 2); fctx.fill();
    fctx.beginPath(); fctx.arc(cx + 13.2, 58.6, 1.4, 0, Math.PI * 2); fctx.fill();
    // Eyebrows
    fctx.strokeStyle = '#3b281c';
    fctx.lineWidth = 2.4;
    fctx.lineCap = 'round';
    fctx.beginPath(); fctx.moveTo(cx - 18, 51); fctx.quadraticCurveTo(cx - 12, 48, cx - 7, 51); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(cx + 7, 51); fctx.quadraticCurveTo(cx + 12, 48, cx + 18, 51); fctx.stroke();
    // Warm smile
    fctx.strokeStyle = '#8a4638';
    fctx.lineWidth = 2.2;
    fctx.beginPath(); fctx.arc(cx, 71, 7.5, 0.18 * Math.PI, 0.82 * Math.PI); fctx.stroke();
    const tex = new THREE.CanvasTexture(fc);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  });
  const hairMats = hairColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
  const bagMats = bagColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.76 }));
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const darkShoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.35 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.72 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Shared sculpted character geometries (zero per-person geometry allocation!)
  const headGeo = new THREE.SphereGeometry(0.115, 12, 10);
  const hairCapGeo = new THREE.SphereGeometry(0.123, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const ponyGeo = new THREE.SphereGeometry(0.062, 8, 6);
  const neckGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.08, 8);
  const torsoGeo = new THREE.CylinderGeometry(0.145, 0.115, 0.44, 10);
  const pelvisGeo = new THREE.CylinderGeometry(0.115, 0.105, 0.13, 10);
  const shoulderGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const armGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.34, 8);
  const handGeo = new THREE.SphereGeometry(0.034, 7, 6);
  const legGeo = new THREE.CylinderGeometry(0.052, 0.040, 0.48, 8);
  const shoeGeo = new THREE.BoxGeometry(0.085, 0.065, 0.165);
  const bagGeo = new THREE.BoxGeometry(0.20, 0.27, 0.11);
  const wheelGeo = new THREE.TorusGeometry(0.24, 0.030, 8, 18);
  const spokeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.44, 5);
  const tubeGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6);

  function addTube(parent, p0, p1, mat) {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();
    if (len < 0.001) return;
    const m = new THREE.Mesh(tubeGeo, mat);
    m.scale.set(1, len, 1);
    m.position.copy(p0).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
  }

  for (let ci = 0; ci < gradeCities.length; ci++) {
    const city = gradeCities[ci];
    const [cx, , cz] = city.pos;
    const innerXSign = cx > 0 ? -1 : 1;
    const innerZSign = cz > 0 ? -1 : 1;

    // 8 Articulated Pedestrians strolling along each campus's wide travertine promenades
    for (let i = 0; i < 8; i++) {
      const ped = new THREE.Group();
      const idx = ci * 8 + i;
      const coatMat = jacketMats[idx % jacketMats.length];
      const pantMat = pantMats[idx % pantMats.length];
      const skinMat = skinMats[idx % skinMats.length];
      const hairMat = hairMats[idx % hairMats.length];

      // Sculpted torso, pelvis & collar/neck
      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.scale.set(1.18, 1, 0.78);
      torso.position.y = 0.86;
      torso.castShadow = true;
      const pelvis = new THREE.Mesh(pelvisGeo, pantMat);
      pelvis.scale.set(1.14, 1, 0.78);
      pelvis.position.y = 0.59;
      const neck = new THREE.Mesh(neckGeo, skinMat);
      neck.position.y = 1.11;

      // Head + expressive face texture + distinct hairstyle (cap / bob / ponytail)
      const head = new THREE.Mesh(headGeo, faceMats[idx % faceMats.length]);
      head.scale.set(0.95, 1.08, 0.98);
      head.position.y = 1.24;
      const hair = new THREE.Mesh(hairCapGeo, hairMat);
      hair.position.set(0, 1.255, -0.01);
      hair.rotation.x = -0.18;
      ped.add(torso, pelvis, neck, head, hair);

      if (idx % 3 === 0) {
        const pony = new THREE.Mesh(ponyGeo, hairMat);
        pony.scale.set(0.8, 1.35, 0.8);
        pony.position.set(0, 1.21, -0.13);
        ped.add(pony);
      }
      if (idx % 2 === 0) {
        const bag = new THREE.Mesh(bagGeo, bagMats[idx % bagMats.length]);
        bag.position.set(0, 0.88, -0.14);
        ped.add(bag);
      }

      // Shoulder-pivoted articulated arms
      const makeArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.195, 1.03, 0);
        const sh = new THREE.Mesh(shoulderGeo, coatMat);
        const sleeve = new THREE.Mesh(armGeo, coatMat);
        sleeve.position.y = -0.18;
        const hand = new THREE.Mesh(handGeo, skinMat);
        hand.position.y = -0.365;
        pivot.add(sh, sleeve, hand);
        mergeStaticSubtree(THREE, pivot, { minShadowRadius: 1.0 });
        ped.add(pivot);
        return pivot;
      };
      const armL = makeArm(-1);
      const armR = makeArm(1);

      // Hip-pivoted articulated legs + sneakers
      const makeLeg = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.072, 0.56, 0);
        const leg = new THREE.Mesh(legGeo, pantMat);
        leg.position.y = -0.25;
        const shoe = new THREE.Mesh(shoeGeo, idx % 2 === 0 ? shoeMat : darkShoeMat);
        shoe.position.set(0, -0.51, 0.038);
        pivot.add(leg, shoe);
        ped.add(pivot);
        return pivot;
      };
      const legL = makeLeg(-1);
      const legR = makeLeg(1);

      ped.scale.setScalar(1.16);
      // Merge static torso/pelvis/neck/hair/bag parts per character while keeping articulated limbs moving
      mergeStaticSubtree(THREE, ped, {
        dynamicObjects: new Set([armL, armR, legL, legR]),
        minShadowRadius: 0.45
      });

      const onXWalk = i % 2 === 0;
      const laneJitter = ((i % 4) - 1.5) * 0.38;
      const span = onXWalk ? 15.0 : 11.2;
      const fixedCoord = onXWalk
        ? cz - innerZSign * 4.4 + laneJitter
        : cx - innerXSign * 10.6 + laneJitter;
      const origin = onXWalk ? cx : cz;
      const phase = (i / 8) * Math.PI * 2 + ci * 0.9;
      const speed = 0.26 + (i % 3) * 0.07;

      root.add(ped);
      walkers.push({ ped, legL, legR, armL, armR, onXWalk, fixedCoord, origin, span, phase, speed });
    }

    // 2 Detailed Campus Cyclists riding smooth perimeter paths inside each university
    for (let b = 0; b < 2; b++) {
      const cyc = new THREE.Group();
      const idx = ci * 2 + b;
      const riderJacket = jacketMats[(idx + 2) % jacketMats.length];
      const riderSkin = skinMats[idx % skinMats.length];

      // Spoked front & rear bicycle wheels
      const makeWheel = (zPos) => {
        const wg = new THREE.Group();
        wg.position.set(0, 0.25, zPos);
        const tire = new THREE.Mesh(wheelGeo, wheelMat);
        tire.rotation.y = Math.PI / 2;
        wg.add(tire);
        for (let s = 0; s < 3; s++) {
          const sp = new THREE.Mesh(spokeGeo, rimMat);
          sp.rotation.x = (s / 3) * Math.PI;
          wg.add(sp);
        }
        mergeStaticSubtree(THREE, wg, { minShadowRadius: 1.0 });
        cyc.add(wg);
        return wg;
      };
      const wFront = makeWheel(0.46);
      const wBack = makeWheel(-0.46);

      // Diamond tubular bicycle frame + front fork + handlebars + saddle + headlight
      const pRear = new THREE.Vector3(0, 0.25, -0.46);
      const pCrank = new THREE.Vector3(0, 0.24, -0.06);
      const pSeat = new THREE.Vector3(0, 0.62, -0.18);
      const pHead = new THREE.Vector3(0, 0.65, 0.34);
      const pFront = new THREE.Vector3(0, 0.25, 0.46);
      addTube(cyc, pRear, pCrank, frameMat);
      addTube(cyc, pRear, pSeat, frameMat);
      addTube(cyc, pCrank, pSeat, frameMat);
      addTube(cyc, pCrank, pHead, frameMat);
      addTube(cyc, pSeat, pHead, frameMat);
      addTube(cyc, pHead, pFront, frameMat);

      const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6), seatMat);
      handleBar.rotation.z = Math.PI / 2;
      handleBar.position.set(0, 0.72, 0.32);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.22), seatMat);
      saddle.position.set(0, 0.67, -0.19);
      const bikeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), lampMat);
      bikeLamp.position.set(0, 0.68, 0.39);
      cyc.add(handleBar, saddle, bikeLamp);

      // Helmeted rider leaning forward with arms on handlebars & articulated pedaling legs
      const riderTorso = new THREE.Mesh(torsoGeo, riderJacket);
      riderTorso.scale.set(1.12, 0.96, 0.76);
      riderTorso.position.set(0, 0.94, -0.06);
      riderTorso.rotation.x = 0.42;
      riderTorso.castShadow = true;

      const riderHead = new THREE.Mesh(headGeo, riderSkin);
      riderHead.position.set(0, 1.24, 0.08);
      const helmet = new THREE.Mesh(hairCapGeo, new THREE.MeshStandardMaterial({ color: city.accentHex, roughness: 0.35 }));
      helmet.scale.set(1.08, 1.05, 1.15);
      helmet.position.set(0, 1.26, 0.08);
      cyc.add(riderTorso, riderHead, helmet);

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(armGeo, riderJacket);
        arm.position.set(side * 0.17, 0.89, 0.18);
        arm.rotation.x = -0.82;
        cyc.add(arm);
      }

      const legL = new THREE.Group();
      legL.position.set(-0.08, 0.68, -0.16);
      const legMeshL = new THREE.Mesh(legGeo, pantMats[0]);
      legMeshL.position.y = -0.22;
      legL.add(legMeshL);
      const legR = new THREE.Group();
      legR.position.set(0.08, 0.68, -0.16);
      const legMeshR = new THREE.Mesh(legGeo, pantMats[0]);
      legMeshR.position.y = -0.22;
      legR.add(legMeshR);
      cyc.add(legL, legR);

      cyc.scale.setScalar(1.16);
      // Merge the 6-tube diamond frame + handlebars + saddle + rider upper body into minimal draw calls
      mergeStaticSubtree(THREE, cyc, {
        dynamicObjects: new Set([wFront, wBack, legL, legR]),
        minShadowRadius: 0.45
      });
      root.add(cyc);
      cyclists.push({
        grp: cyc,
        wFront,
        wBack,
        legL,
        legR,
        cx,
        cz,
        halfX: 16.4,
        halfZ: 12.6,
        s: b * 48 + ci * 13,
        dir: b === 0 ? 1 : -1,
        speed: 3.1 + b * 0.5
      });
    }
  }

  scene.add(root);

  function update(dt, elapsed) {
    for (const w of walkers) {
      w.phase += dt * w.speed;
      const along = Math.sin(w.phase) * w.span;
      const dir = Math.cos(w.phase) >= 0 ? 1 : -1;
      const bob = Math.abs(Math.sin(elapsed * 7.2 + w.phase * 4.0)) * 0.032;
      if (w.onXWalk) {
        w.ped.position.set(w.origin + along, 0.34 + bob, w.fixedCoord);
        w.ped.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        w.ped.position.set(w.fixedCoord, 0.34 + bob, w.origin + along);
        w.ped.rotation.y = dir > 0 ? 0 : Math.PI;
      }
      const stride = Math.sin(elapsed * 7.2 + w.phase * 4.0) * 0.46;
      w.legL.rotation.x = stride;
      w.legR.rotation.x = -stride;
      w.armL.rotation.x = -stride * 0.72;
      w.armR.rotation.x = stride * 0.72;
    }

    for (const c of cyclists) {
      const ref = sampleLoop(c.s, c.halfX, c.halfZ, 2.2);
      c.s = ((c.s + dt * c.speed * c.dir) % ref.totalLen + ref.totalLen) % ref.totalLen;
      const pt = sampleLoop(c.s, c.halfX, c.halfZ, 2.2);
      c.grp.position.set(c.cx + pt.x, 0.33, c.cz + pt.z);
      c.grp.rotation.y = Math.atan2(pt.tx * c.dir, pt.tz * c.dir);
      c.wFront.rotation.x += dt * 11;
      c.wBack.rotation.x += dt * 11;
      const pedal = Math.sin(elapsed * 8.5 + c.s) * 0.42;
      c.legL.rotation.x = -0.25 + pedal;
      c.legR.rotation.x = -0.25 - pedal;
    }
  }

  return { group: root, update };
}

/**
 * 3. Four Signature Machine-Skill + Anatomy Campus Physics Monuments (with clickable Quest Beacons)
 */
export function buildSignatureMonuments(THREE, cityGroups, gradeCities, archMats) {
  const pickMeshes = [];
  const animItems = {
    archimedesCube: null,
    archimedesRipple: null,
    waveBars: [],
    dynamoWheel: null,
    prismSpectrum: null,
    foucaultPendulum: null,
    questBeacons: []
  };

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6b05c, roughness: 0.24, metalness: 0.92 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd6dce4, roughness: 0.26, metalness: 0.88 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.52, metalness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xdbf4ff, roughness: 0.05, metalness: 0.04, transparent: true, opacity: 0.36, clearcoat: 1.0 })
    : new THREE.MeshStandardMaterial({ color: 0xdbf4ff, roughness: 0.08, transparent: true, opacity: 0.36 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.62 });

  for (const m of FIELD_MONUMENTS) {
    const cityEntry = cityGroups.get(m.cityId);
    const city = gradeCities.find((c) => c.id === m.cityId);
    if (!cityEntry || !city) continue;
    const grp = new THREE.Group();
    grp.position.set(...m.localPos);

    // Base travertine plinth for every monument
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.26, 24), archMats.travertine || steelMat);
    plinth.position.y = 0.13;
    plinth.receiveShadow = true;
    grp.add(plinth);

    if (m.id === 'archimedes_basin') {
      // Grade 9: Archimedes Hydrostatic Lift Tank + Hydraulic Brass Crane
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 1.35, 24, 1, true), glassMat);
      tank.position.y = 0.94;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 1.05, 24), waterMat);
      water.position.y = 0.80;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.06, 10, 28), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.62;
      // Hydraulic crane gantry arch
      for (const sx of [-1.62, 1.62]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.1, 14), darkIronMat);
        col.position.set(sx, 1.80, 0);
        col.castShadow = true;
        grp.add(col);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.34), brassMat);
      beam.position.y = 3.35;
      beam.castShadow = true;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), brassMat);
      cube.position.y = 1.45;
      cube.castShadow = true;
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8), steelMat);
      cable.position.y = 2.4;
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.65, 24),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 1.34;
      grp.add(tank, water, rim, beam, cube, cable, ripple);
      animItems.archimedesCube = { cube, cable };
      animItems.archimedesRipple = ripple;
    } else if (m.id === 'wave_flume_dynamo') {
      // Grade 10: Coastal Wave Flume Tank + Rotating Magnetic Generator Flywheel
      const flumeBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.35), darkIronMat);
      flumeBase.position.y = 0.36;
      const flumeGlass = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.92, 1.2), glassMat);
      flumeGlass.position.y = 0.92;
      grp.add(flumeBase, flumeGlass);
      for (let i = 0; i < 12; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.56, 1.04), waterMat);
        bar.position.set(-1.26 + i * 0.23, 0.78, 0);
        bar.userData.idx = i;
        grp.add(bar);
        animItems.waveBars.push(bar);
      }
      // Dynamo flywheel on left end
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.075, 10, 24), brassMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 14), steelMat);
      hub.rotation.x = Math.PI / 2;
      for (let k = 0; k < 4; k++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.06), steelMat);
        sp.rotation.z = (k * Math.PI) / 4;
        wheel.add(sp);
      }
      wheel.add(rim, hub);
      wheel.position.set(-1.72, 1.15, 0);
      wheel.rotation.y = Math.PI / 2;
      grp.add(wheel);
      animItems.dynamoWheel = wheel;
    } else if (m.id === 'prism_bridge') {
      // Grade 11: Elevated Optical Glass Prism splitting Cyan Laser into RGB Spectral Fan
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.35, 16), darkIronMat);
      pedestal.position.y = 0.92;
      const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.2, 3), glassMat);
      prism.position.y = 2.15;
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.75, 14), brassMat);
      emitter.rotation.z = Math.PI / 2;
      emitter.position.set(-1.55, 2.15, 0);
      const inBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1.25, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      inBeam.rotation.z = Math.PI / 2;
      inBeam.position.set(-0.78, 2.15, 0);
      grp.add(pedestal, prism, emitter, inBeam);

      const specGrp = new THREE.Group();
      const specColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x8b5cf6];
      specColors.forEach((hex, idx) => {
        const ang = -0.32 + idx * 0.13;
        const ray = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 2.15, 8),
          new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.88 })
        );
        ray.rotation.z = Math.PI / 2 + ang;
        ray.position.set(1.12, 2.15 + Math.sin(ang) * 0.95, (idx - 2.5) * 0.12);
        specGrp.add(ray);
      });
      grp.add(specGrp);
      animItems.prismSpectrum = specGrp;
    } else if (m.id === 'foucault_tower') {
      // Grade 12: Glass-and-Brass Foucault Pendulum Pavilion
      const floorCompass = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.48, 32),
        new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      floorCompass.rotation.x = -Math.PI / 2;
      floorCompass.position.y = 0.28;
      grp.add(floorCompass);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.85, 12), brassMat);
        col.position.set(Math.cos(a) * 1.45, 2.18, Math.sin(a) * 1.45);
        col.castShadow = true;
        grp.add(col);
      }
      const crown = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.10, 10, 28), brassMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 4.10;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.48, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
      dome.position.y = 4.10;
      const pivot = new THREE.Group();
      pivot.position.y = 4.10;
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.05, 8), steelMat);
      wire.position.y = -1.525;
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), brassMat);
      bob.position.y = -3.08;
      bob.castShadow = true;
      pivot.add(wire, bob);
      grp.add(crown, dome, pivot);
      animItems.foucaultPendulum = pivot;
    }

    // Floating glowing interactive Quest Beacon diamond above each monument
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: city.accentHex,
        emissive: city.accentHex,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.35
      })
    );
    beacon.position.y = m.id === 'foucault_tower' ? 6.1 : 4.4;
    beacon.userData.monumentId = m.id;
    grp.add(beacon);
    animItems.questBeacons.push(beacon);

    // Invisible generous hit-sphere for easy clicking from orbit or walk view
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 6.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 3.1;
    hit.userData.monumentId = m.id;
    hit.userData.cityId = m.cityId;
    grp.add(hit);
    pickMeshes.push(hit, beacon);

    cityEntry.group.add(grp);
  }

  function update(elapsed) {
    if (animItems.archimedesCube) {
      const y = 1.32 + Math.sin(elapsed * 1.45) * 0.42;
      animItems.archimedesCube.cube.position.y = y;
      const cableLen = Math.max(0.2, 3.35 - y);
      animItems.archimedesCube.cable.scale.y = cableLen / 1.9;
      animItems.archimedesCube.cable.position.y = (3.35 + y) * 0.5;
    }
    if (animItems.archimedesRipple) {
      const s = 0.85 + 0.45 * ((elapsed * 0.55) % 1);
      animItems.archimedesRipple.scale.setScalar(s);
      animItems.archimedesRipple.material.opacity = 0.72 * (1 - ((elapsed * 0.55) % 1));
    }
    for (const bar of animItems.waveBars) {
      const h = 0.52 + Math.sin(elapsed * 4.2 - bar.userData.idx * 0.65) * 0.22;
      bar.scale.y = h / 0.56;
      bar.position.y = 0.48 + h * 0.5;
    }
    if (animItems.dynamoWheel) {
      animItems.dynamoWheel.rotation.z -= 0.045;
    }
    if (animItems.foucaultPendulum) {
      animItems.foucaultPendulum.rotation.z = Math.sin(elapsed * 1.55) * 0.34;
      animItems.foucaultPendulum.rotation.y = elapsed * 0.14;
    }
    for (let i = 0; i < animItems.questBeacons.length; i++) {
      const b = animItems.questBeacons[i];
      b.rotation.y = elapsed * 1.6 + i;
      b.position.y += Math.sin(elapsed * 2.8 + i) * 0.004;
    }
  }

  return { pickMeshes, update };
}

/**
 * 4. Dynamic Weather & Atmosphere Engine (Açık / Yağmur / Sisli / Rüzgarlı)
 */
export function createWeatherSystem(THREE, scene, archMats) {
  let mode = 'clear';
  const RAIN_COUNT = 1600;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainMeta = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 165;
    const ry = Math.random() * 52;
    const rz = (Math.random() - 0.5) * 145;
    const spd = 28 + Math.random() * 14;
    rainMeta.push({ x: rx, y: ry, z: rz, spd });
    const off = i * 6;
    rainPos[off] = rx; rainPos[off + 1] = ry; rainPos[off + 2] = rz;
    rainPos[off + 3] = rx - 0.18; rainPos[off + 4] = ry - 1.15; rainPos[off + 5] = rz - 0.12;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xcbe9ff, transparent: true, opacity: 0.46, depthWrite: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // Subtle ambient lightning flash directional light for rainstorms
  const flashLight = new THREE.DirectionalLight(0xe0f2fe, 0);
  flashLight.position.set(-40, 85, 35);
  scene.add(flashLight);
  let nextFlash = 4.5;
  let flashTimer = 0;

  const baseAsphaltRough = archMats?.asphalt ? archMats.asphalt.roughness : 0.78;
  const baseAsphaltMetal = archMats?.asphalt ? archMats.asphalt.metalness : 0.05;

  function setMode(nextMode) {
    mode = ['clear', 'rain', 'fog', 'wind'].includes(nextMode) ? nextMode : 'clear';
    rainLines.visible = mode === 'rain';
    if (archMats?.asphalt) {
      // Wet glistening asphalt during rain!
      archMats.asphalt.roughness = mode === 'rain' ? 0.18 : baseAsphaltRough;
      archMats.asphalt.metalness = mode === 'rain' ? 0.38 : baseAsphaltMetal;
      archMats.asphalt.needsUpdate = true;
    }
  }

  function getMultipliers() {
    if (mode === 'wind') return { turbineMult: 2.75, flagMult: 2.4, waveMult: 1.85, fogNearMult: 0.94, fogFarMult: 0.92 };
    if (mode === 'rain') return { turbineMult: 1.55, flagMult: 1.5, waveMult: 1.45, fogNearMult: 0.62, fogFarMult: 0.66 };
    if (mode === 'fog') return { turbineMult: 0.70, flagMult: 0.65, waveMult: 0.75, fogNearMult: 0.34, fogFarMult: 0.44 };
    return { turbineMult: 1.0, flagMult: 1.0, waveMult: 1.0, fogNearMult: 1.0, fogFarMult: 1.0 };
  }

  function update(dt) {
    if (mode === 'rain') {
      const attr = rainGeo.getAttribute('position');
      const arr = attr.array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const m = rainMeta[i];
        m.y -= m.spd * dt;
        m.x -= 3.2 * dt;
        if (m.y < -1.0) {
          m.y = 48 + Math.random() * 8;
          m.x = (Math.random() - 0.5) * 165;
        }
        const off = i * 6;
        arr[off] = m.x; arr[off + 1] = m.y; arr[off + 2] = m.z;
        arr[off + 3] = m.x - 0.24; arr[off + 4] = m.y - 1.28; arr[off + 5] = m.z - 0.14;
      }
      attr.needsUpdate = true;

      nextFlash -= dt;
      if (nextFlash <= 0) {
        flashTimer = 0.24;
        nextFlash = 5.5 + Math.random() * 7.5;
      }
      if (flashTimer > 0) {
        flashTimer -= dt;
        flashLight.intensity = flashTimer > 0.12 ? 3.2 : (flashTimer > 0.05 ? 0.4 : 2.1);
      } else {
        flashLight.intensity = 0;
      }
    } else {
      flashLight.intensity = 0;
    }
  }

  return { setMode, getMode: () => mode, getMultipliers, update };
}

/**
 * 5. Live 3D Physics Vector & Telemetry Overlay Layer (F_k, v, a_m, P kW)
 */
export function createPhysicsOverlayLayer(THREE, scene, animState, monorailCtrl, gradeCities) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  function makeVectorArrow(colorHex) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const shaftGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 10);
    shaftGeo.translate(0, 0.5, 0);
    const headGeo = new THREE.ConeGeometry(0.28, 0.56, 12);
    headGeo.translate(0, 0.28, 0);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    const head = new THREE.Mesh(headGeo, mat);
    grp.add(shaft, head);
    root.add(grp);
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    return {
      grp,
      set(ox, oy, oz, dx, dy, dz) {
        const len = Math.hypot(dx, dy, dz);
        if (len < 0.08) { grp.visible = false; return; }
        grp.visible = true;
        grp.position.set(ox, oy, oz);
        dir.set(dx / len, dy / len, dz / len);
        grp.quaternion.setFromUnitVectors(up, dir);
        const headH = Math.min(0.68, len * 0.34);
        const sLen = Math.max(0.05, len - headH);
        shaft.scale.set(1, sLen, 1);
        head.position.set(0, sLen, 0);
      }
    };
  }

  function makeBadgeSprite(text, accentHex = '#38bdf8', scaleW = 5.4, scaleH = 1.18) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 84;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const paint = (nextText) => {
      ctx.clearRect(0, 0, 384, 84);
      ctx.fillStyle = 'rgba(9, 17, 30, 0.88)';
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(6, 6, 372, 72, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 23px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nextText, 192, 43);
      tex.needsUpdate = true;
    };
    paint(text);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(scaleW, scaleH, 1);
    root.add(sp);
    return { sprite: sp, paint };
  }

  // Create buoyancy + velocity vectors for ships
  const shipsList = animState.ships || [];
  const shipVectors = shipsList.map(() => ({
    buoyancy: makeVectorArrow(0x22d3ee),
    velocity: makeVectorArrow(0x10b981)
  }));

  // Velocity + centripetal acceleration vectors for monorail trains + 4 electric shuttles
  const trainVectors = (monorailCtrl?.trains || []).map(() => ({
    vel: makeVectorArrow(0x10b981),
    acc: makeVectorArrow(0xf59e0b)
  }));
  const shuttleIndices = [];
  animState.cars.forEach((car, idx) => { if (idx % 4 === 0) shuttleIndices.push(idx); });
  const shuttleVectors = shuttleIndices.map(() => makeVectorArrow(0x34d399));

  // Floating physics telemetry sprites over key installations
  const windBadge = makeBadgeSprite('P = 420 kW', '#f59e0b');
  windBadge.sprite.position.set(gradeCities[1].pos[0] + 12.2, 11.5, gradeCities[1].pos[2] - 9.2);
  const shipBadge = makeBadgeSprite('F_k = V·d·g', '#22d3ee', 4.8, 1.05);
  const trainBadge = makeBadgeSprite('v = 8.6 m/s', '#10b981', 3.4, 0.78);
  const synchBadge = makeBadgeSprite('B = 4.2 T · E = 6 GeV', '#a78bfa', 6.2, 1.25);
  synchBadge.sprite.position.set(gradeCities[3].pos[0] - 10.8, 7.6, gradeCities[3].pos[2] + 8.2);
  const opticsBadge = makeBadgeSprite('n₁ sinθ₁ = n₂ sinθ₂', '#38bdf8', 6.2, 1.25);
  opticsBadge.sprite.position.set(gradeCities[2].pos[0] + 10.6, 10.2, gradeCities[2].pos[2] - 8.8);

  let lastPowerKw = -1;

  function setVisible(on) {
    root.visible = Boolean(on);
  }

  function update(weatherMult = 1.0) {
    if (!root.visible) return;
    // Update ship buoyancy & velocity arrows
    const ships = animState.ships || [];
    shipBadge.sprite.visible = ships.length > 0;
    ships.forEach((ship, i) => {
      const sv = shipVectors[i];
      if (!sv) return;
      const p = ship.position;
      sv.buoyancy.set(p.x, p.y + 1.8, p.z, 0, 3.6, 0);
      const yaw = ship.rotation.y;
      if (ship.userData?.axis === 'x') {
        sv.velocity.set(p.x, p.y + 1.6, p.z, Math.cos(yaw) * 4.2, 0, -Math.sin(yaw) * 4.2);
      } else {
        sv.velocity.set(p.x, p.y + 1.6, p.z, Math.sin(yaw) * 4.2, 0, Math.cos(yaw) * 4.2);
      }
      if (i === 0) shipBadge.sprite.position.set(p.x, p.y + 5.8, p.z);
    });

    // Update monorail velocity + inward centripetal acceleration arrows
    (monorailCtrl?.trains || []).forEach((tr, i) => {
      const tv = trainVectors[i];
      const lead = tr.leadCar;
      if (!tv || !lead) return;
      const p = lead.position;
      const yaw = lead.rotation.y;
      const vx = Math.sin(yaw);
      const vz = Math.cos(yaw);
      tv.vel.set(p.x, p.y + 1.5, p.z, vx * 4.4, 0, vz * 4.4);
      if (tr.curvature > 0.01) {
        // Point inward toward center of turn
        const inX = -p.x;
        const inZ = -p.z;
        const mag = Math.hypot(inX, inZ) || 1;
        tv.acc.set(p.x, p.y + 1.5, p.z, (inX / mag) * 3.2, 0, (inZ / mag) * 3.2);
      } else {
        tv.acc.set(0, 0, 0, 0, 0, 0);
      }
      if (i === 0) trainBadge.sprite.position.set(p.x, p.y + 4.0, p.z);
    });

    // Update campus electric shuttle velocity vectors
    shuttleIndices.forEach((carIdx, i) => {
      const car = animState.cars[carIdx];
      if (!car) return;
      const p = car.position;
      const yaw = car.rotation.y;
      shuttleVectors[i].set(p.x, p.y + 1.25, p.z, Math.sin(yaw) * 3.0, 0, Math.cos(yaw) * 3.0);
    });

    // Dynamic turbine power readout reacting to live weather wind speed!
    const kw = Math.round(420 * Math.pow(weatherMult, 1.45));
    if (kw !== lastPowerKw) {
      lastPowerKw = kw;
      windBadge.paint(`P = ${kw} kW`);
    }
  }

  return { setVisible, isVisible: () => root.visible, update };
}

/**
 * 6. Interior Laboratory Dioramas + Faculty Building Roof/Shell Cutaway System
 */
export function buildInteriorCutawaySystem(THREE, cityGroups, gradeCities) {
  const interiorGroups = [];
  const cutawayTargets = []; // meshes in main faculty buildings to fade when İç Kesit is ON
  let enabled = false;

  const benchMat = new THREE.MeshStandardMaterial({ color: 0x68432b, roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6b05c, roughness: 0.25, metalness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });

  // Main faculty building approximate local centers in each grade campus
  const facultyAnchors = [
    { cityId: 'grade9', localPos: [-10.8, 0.35, -9.8], accent: 0x0ea5e9 },
    { cityId: 'grade10', localPos: [-10.4, 0.35, -9.8], accent: 0xf59e0b },
    { cityId: 'grade11', localPos: [10.6, 0.35, -8.8], accent: 0x00b8d9 },
    { cityId: 'grade12', localPos: [10.6, 0.35, -9.2], accent: 0x7c3aed }
  ];

  for (const fa of facultyAnchors) {
    const entry = cityGroups.get(fa.cityId);
    if (!entry) continue;

    // Collect faculty building shell meshes near the anchor so we can turn them translucent
    const anchorVec = new THREE.Vector3(...fa.localPos);
    const tmpPos = new THREE.Vector3();
    entry.group.updateMatrixWorld(true);
    entry.group.traverse((obj) => {
      if (!obj.isMesh || !obj.material || obj.material.visible === false) return;
      // Skip ground/plaza planes and monument beacons
      if (obj.userData.monumentId) return;
      obj.getWorldPosition(tmpPos);
      entry.group.worldToLocal(tmpPos);
      if (tmpPos.y > 0.65 && tmpPos.y < 6.2 && Math.hypot(tmpPos.x - anchorVec.x, tmpPos.z - anchorVec.z) < 5.6) {
        cutawayTargets.push({ mesh: obj, origMat: obj.material });
      }
    });

    // Build glowing miniature 3D laboratory interior diorama directly inside the faculty hall!
    const lab = new THREE.Group();
    lab.position.set(...fa.localPos);
    lab.visible = false;

    const glowMat = new THREE.MeshStandardMaterial({
      color: fa.accent,
      emissive: fa.accent,
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 2.6), floorMat);
    floor.position.y = 0.08;
    lab.add(floor);

    // 3 miniature glowing physics lab workbenches inside the hall
    for (const bx of [-2.2, 0, 2.2]) {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.9), benchMat);
      table.position.set(bx, 0.32, 0);
      const rig = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.55, 14), brassMat);
      rig.position.set(bx - 0.3, 0.80, 0);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.08), glowMat);
      screen.position.set(bx + 0.32, 0.72, -0.15);
      lab.add(table, rig, screen);
    }

    // Glowing overhead lab light strip
    const ceilingStrip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 0.22), glowMat);
    ceilingStrip.position.y = 2.45;
    lab.add(ceilingStrip);

    entry.group.add(lab);
    interiorGroups.push(lab);
  }

  const xRayShellMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15, transparent: true, opacity: 0.18, depthWrite: false });

  function setEnabled(on) {
    enabled = Boolean(on);
    for (const t of cutawayTargets) {
      t.mesh.material = enabled ? xRayShellMat : t.origMat;
    }
    for (const lab of interiorGroups) {
      lab.visible = enabled;
    }
  }

  return {
    setEnabled,
    isEnabled: () => enabled,
    getProtectedObjects: () => [...cutawayTargets.map((t) => t.mesh), ...interiorGroups]
  };
}
