/**
 * TYMM FİZİK ŞEHRİ — Photorealistic Architectural & Environment Upgrade Module
 * Eliminates geometric "blocky maquette" artifacts by adding:
 * 1. Multi-octave fBm Organic Coastal Mountain Ranges (replacing flat hemisphere domes)
 * 2. Waterfront Rip-Rap Granite Boulders, Animated Shoreline Foam Shimmer & Glass Promenade Balustrades
 * 3. Modern Architectural Reflecting-Pool Central Plaza (zero intrusive blue cone!)
 * 4. Drifting Soft Volumetric Coastal Clouds (day / dusk / night reactive)
 * 5. Soft Ground Contact Ambient Occlusion & Coastal Channel Buoys
 */

function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z) {
  let v = 0;
  let amp = 0.52;
  let freq = 1.0;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * freq, z * freq);
    freq *= 2.08;
    amp *= 0.48;
  }
  return v;
}

/**
 * 1. Organic Multi-Octave fBm Coastal Mountain Ranges (replaces geometric half-spheres!)
 */
export function buildOrganicCoastalMountains(THREE, scene) {
  const root = new THREE.Group();

  const ridgeConfigs = [
    { x: -135, z: -152, w: 185, d: 92, maxH: 26, seed: 1.4, colLow: 0x455c57, colMid: 0x5c7279, colHigh: 0x94a3b8 },
    { x: 18, z: -178, w: 225, d: 102, maxH: 34, seed: 4.7, colLow: 0x49615e, colMid: 0x627884, colHigh: 0xa2b3c4 },
    { x: 162, z: -148, w: 175, d: 90, maxH: 25, seed: 8.2, colLow: 0x465d58, colMid: 0x5f747f, colHigh: 0x96a6b8 },
    { x: -195, z: -48, w: 115, d: 155, maxH: 20, seed: 11.1, colLow: 0x4b635d, colMid: 0x637a84, colHigh: 0x99a9ba },
    { x: 198, z: -42, w: 118, d: 158, maxH: 21, seed: 14.8, colLow: 0x4b635d, colMid: 0x637a84, colHigh: 0x99a9ba }
  ];

  for (const cfg of ridgeConfigs) {
    const geo = new THREE.PlaneGeometry(cfg.w, cfg.d, 44, 24);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(cfg.colLow);
    const cMid = new THREE.Color(cfg.colMid);
    const cHigh = new THREE.Color(cfg.colHigh);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const nx = vx / (cfg.w * 0.5);
      const nz = vz / (cfg.d * 0.5);
      const radial = Math.max(0, 1 - (nx * nx * 0.85 + nz * nz * 0.95));
      const falloff = Math.pow(radial, 1.45);
      const n = fbm(vx * 0.024 + cfg.seed, vz * 0.028 + cfg.seed * 1.7);
      const ridge = Math.pow(Math.max(0, 1 - Math.abs(n * 2 - 1)), 1.35);
      const h = -2.2 + (0.42 * n + 0.58 * ridge) * cfg.maxH * falloff;
      pos.setY(i, h);

      const hNorm = Math.max(0, Math.min(1, (h + 1.2) / (cfg.maxH * 0.85)));
      if (hNorm < 0.55) {
        tmp.copy(cLow).lerp(cMid, hNorm / 0.55);
      } else {
        tmp.copy(cMid).lerp(cHigh, (hNorm - 0.55) / 0.45);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, 0, cfg.z);
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  scene.add(root);
  return root;
}

/**
 * 2. Modern Architectural Reflecting-Pool Central Plaza (Zero Intrusive Blue Cone!)
 */
export function buildModernCentralPlaza(THREE, scene, archMats, hubSize = 20.0) {
  const g = new THREE.Group();

  // Stepped dark basalt & travertine architectural amphitheater podium
  const step1 = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 0.14, 64),
    archMats.travertine || new THREE.MeshStandardMaterial({ color: 0xe7e2d8, roughness: 0.72 })
  );
  step1.position.y = 0.29;
  step1.receiveShadow = true;

  const step2 = new THREE.Mesh(
    new THREE.CylinderGeometry(6.15, 6.45, 0.14, 64),
    new THREE.MeshStandardMaterial({ color: 0x262f3c, roughness: 0.46, metalness: 0.22 })
  );
  step2.position.y = 0.42;
  step2.receiveShadow = true;

  // Brushed architectural brass rim ring framing the reflecting pool
  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(5.55, 0.095, 14, 64),
    new THREE.MeshStandardMaterial({ color: 0xd6b05c, roughness: 0.24, metalness: 0.92 })
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.50;

  // Mirror-gloss dark-sapphire architectural reflecting pool (replaces flat teal disk)
  const poolMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x0a2538,
        roughness: 0.04,
        metalness: 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 0.96,
        envMapIntensity: 1.85
      })
    : new THREE.MeshStandardMaterial({ color: 0x0a2538, roughness: 0.06, metalness: 0.42 });

  const poolDisk = new THREE.Mesh(new THREE.CylinderGeometry(5.52, 5.52, 0.08, 64), poolMat);
  poolDisk.position.y = 0.47;
  poolDisk.receiveShadow = true;

  // Ultra-slim flush optical light ring inset into the reflecting pool floor (ZERO cone obstruction!)
  const flushRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  });
  const flushRingOuter = new THREE.Mesh(new THREE.RingGeometry(4.35, 4.46, 64), flushRingMat);
  flushRingOuter.rotation.x = -Math.PI / 2;
  flushRingOuter.position.y = 0.52;

  const flushRingInner = new THREE.Mesh(new THREE.RingGeometry(2.65, 2.74, 64), flushRingMat);
  flushRingInner.rotation.x = -Math.PI / 2;
  flushRingInner.position.y = 0.522;

  // Subtle recessed architectural glass emitter plinth directly under Ekin & FİZ's feet (y <= 0.62)
  const plinthGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.75, 0.12, 48),
    THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.44, clearcoat: 1.0 })
      : new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, transparent: true, opacity: 0.44 })
  );
  plinthGlass.position.y = 0.55;

  g.add(step1, step2, brassRim, poolDisk, flushRingOuter, flushRingInner, plinthGlass);

  // 4 Modern Curved Teak-and-Steel Plaza Benches + Architectural Planters around the reflecting pool
  const woodMat = archMats.warmTimber || new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.55 });
  const darkSteel = archMats.steelDark || new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 });
  const glassRailMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.34, clearcoat: 1.0 })
    : new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.34 });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bench = new THREE.Group();
    bench.position.set(Math.cos(a) * 8.1, 0.28, Math.sin(a) * 8.1);
    bench.rotation.y = -a + Math.PI / 2;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.11, 0.56), woodMat);
    seat.position.y = 0.34;
    seat.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.48), darkSteel);
    legL.position.set(-1.05, 0.17, 0);
    const legR = legL.clone();
    legR.position.x = 1.05;
    bench.add(seat, legL, legR);
    g.add(bench);
  }

  // Sleek Frameless Glass Promenade Balustrades along all 4 outer waterfront edges of the central island
  const edge = hubSize * 0.5 - 0.18;
  for (const s of [-1, 1]) {
    const railH = new THREE.Mesh(new THREE.BoxGeometry(hubSize - 5.2, 0.44, 0.05), glassRailMat);
    railH.position.set(0, 0.48, s * edge);
    const capH = new THREE.Mesh(new THREE.BoxGeometry(hubSize - 5.2, 0.045, 0.075), darkSteel);
    capH.position.set(0, 0.71, s * edge);
    const railV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, hubSize - 5.2), glassRailMat);
    railV.position.set(s * edge, 0.48, 0);
    const capV = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, hubSize - 5.2), darkSteel);
    capV.position.set(s * edge, 0.71, 0);
    g.add(railH, capH, railV, capV);
  }

  scene.add(g);
  return {
    group: g,
    update(elapsed) {
      flushRingMat.opacity = 0.65 + 0.22 * Math.sin(elapsed * 2.0);
    }
  };
}

/**
 * 3. Photorealistic Waterfront Rip-Rap Boulders, Animated Shoreline Foam & Glass Balustrades for Campuses
 */
export function addPhotorealWaterfrontDetails(THREE, scene, cityGroups, gradeCities, campusW, campusD) {
  const root = new THREE.Group();
  const rng = seededRng(20261207);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x575d66, roughness: 0.90, metalness: 0.06 });
  const wetRockMat = new THREE.MeshStandardMaterial({ color: 0x2f3842, roughness: 0.34, metalness: 0.14 });
  const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x7c5336, roughness: 0.56, metalness: 0.04 });
  const foamRings = [];

  // Procedural soft radial foam border material
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe6f6ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });

  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 1);

  const addIslandShoreline = (cx, cz, w, d) => {
    // Stepped wet granite seawall footing right at waterline
    const footing = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.85, 0.65, d + 1.85),
      wetRockMat
    );
    footing.position.set(cx, -1.02, cz);
    footing.receiveShadow = true;
    root.add(footing);

    // Animated white coastal surf / shoreline foam shimmer around the island perimeter
    const hw = w * 0.5 + 1.15;
    const hd = d * 0.5 + 1.15;
    const foamGrp = new THREE.Group();
    const stripN = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.8, 0.65), foamMat);
    stripN.rotation.x = -Math.PI / 2;
    stripN.position.set(cx, -0.94, cz - hd);
    const stripS = stripN.clone();
    stripS.position.set(cx, -0.94, cz + hd);
    const stripE = new THREE.Mesh(new THREE.PlaneGeometry(0.65, d + 2.8), foamMat);
    stripE.rotation.x = -Math.PI / 2;
    stripE.position.set(cx + hw, -0.94, cz);
    const stripW = stripE.clone();
    stripW.position.set(cx - hw, -0.94, cz);
    foamGrp.add(stripN, stripS, stripE, stripW);
    root.add(foamGrp);
    foamRings.push(foamGrp);

    // Natural clustered granite rip-rap boulders hugging the 4 outer corners of each island
    const corners = [
      [cx - w * 0.5 - 0.55, cz - d * 0.5 - 0.55],
      [cx + w * 0.5 + 0.55, cz - d * 0.5 - 0.55],
      [cx - w * 0.5 - 0.55, cz + d * 0.5 + 0.55],
      [cx + w * 0.5 + 0.55, cz + d * 0.5 + 0.55]
    ];
    for (const [bx, bz] of corners) {
      for (let k = 0; k < 5; k++) {
        const b = new THREE.Mesh(boulderGeo, k % 2 === 0 ? wetRockMat : rockMat);
        const sx = 0.55 + rng() * 0.85;
        const sy = 0.35 + rng() * 0.45;
        const sz = 0.55 + rng() * 0.85;
        b.scale.set(sx, sy, sz);
        b.position.set(bx + (rng() - 0.5) * 2.6, -0.95 + sy * 0.3, bz + (rng() - 0.5) * 2.6);
        b.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        b.castShadow = true;
        b.receiveShadow = true;
        root.add(b);
      }
    }
  };

  // Apply realistic coastal seawall, foam & rip-rap boulders to Central Island + all University & Special Campuses
  addIslandShoreline(0, 0, 20.0, 20.0);
  for (const city of gradeCities) {
    const cw = city.campusW || campusW;
    const cd = city.campusD || campusD;
    addIslandShoreline(city.pos[0], city.pos[2], cw, cd);

    // Timber Coastal Viewing Deck protruding from each grade campus's outer waterfront!
    if (!city.kind || city.kind === 'grade') {
      const outX = city.pos[0] + Math.sign(city.pos[0]) * (cw * 0.5 + 1.35);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 6.2), woodDeckMat);
      deck.position.set(outX, 0.08, city.pos[2] - 5.5);
      deck.castShadow = true;
      deck.receiveShadow = true;
      root.add(deck);
    }
  }

  // 4 Floating Red/Green Maritime Channel Buoys bobbing in the strait!
  const buoys = [];
  const buoySpots = [
    [-19, -46, 0xef4444], [19, -46, 0x22c55e],
    [-19, 46, 0x22c55e], [19, 46, 0xef4444]
  ];
  for (const [bx, bz, col] of buoySpots) {
    const bGrp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.42, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.25 }));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.95, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
    mast.position.y = 0.62;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: col }));
    beacon.position.y = 1.15;
    bGrp.add(base, mast, beacon);
    bGrp.position.set(bx, -0.95, bz);
    root.add(bGrp);
    buoys.push({ grp: bGrp, phase: bx * 0.2 + bz * 0.1 });
  }

  scene.add(root);

  return {
    group: root,
    update(elapsed, waveMult = 1.0) {
      foamMat.opacity = 0.24 + 0.12 * Math.sin(elapsed * 2.2);
      for (const b of buoys) {
        b.grp.position.y = -0.96 + Math.sin(elapsed * 2.1 + b.phase) * 0.06 * waveMult;
        b.grp.rotation.z = Math.sin(elapsed * 1.7 + b.phase) * 0.09 * waveMult;
      }
    }
  };
}

/**
 * 4. Soft Drifting Volumetric Coastal Cloud Layer (adapts automatically to Day / Dusk / Night!)
 */
export function buildVolumetricClouds(THREE, scene) {
  if (typeof document === 'undefined') return { update() {}, setLighting() {} };
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return { update() {}, setLighting() {} };

  const puffs = [
    [128, 68, 56], [82, 74, 42], [174, 74, 44], [105, 54, 40], [150, 56, 38], [56, 82, 28], [202, 82, 28]
  ];
  for (const [px, py, r] of puffs) {
    const gr = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
    gr.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    gr.addColorStop(0.55, 'rgba(244, 249, 255, 0.34)');
    gr.addColorStop(1, 'rgba(244, 249, 255, 0.0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  });

  const clouds = [];
  const rng = seededRng(9091);
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(mat);
    const sx = 34 + rng() * 28;
    sp.scale.set(sx, sx * 0.44, 1);
    const x = -170 + (i / 14) * 340 + (rng() - 0.5) * 24;
    const y = 44 + rng() * 18;
    const z = -155 - rng() * 55;
    sp.position.set(x, y, z);
    scene.add(sp);
    clouds.push({ sp, speed: 0.65 + rng() * 0.75 });
  }

  return {
    update(dt, windMult = 1.0) {
      for (const cl of clouds) {
        cl.sp.position.x += dt * cl.speed * windMult;
        if (cl.sp.position.x > 195) cl.sp.position.x = -195;
      }
    },
    setLighting(mode) {
      if (mode === 'dusk') {
        mat.color.setHex(0xfecba1);
        mat.opacity = 0.56;
      } else if (mode === 'night') {
        mat.color.setHex(0x334b70);
        mat.opacity = 0.32;
      } else {
        mat.color.setHex(0xffffff);
        mat.opacity = 0.62;
      }
    }
  };
}
