import { crossing } from './rail_math.js';
/**
 * TYMM FİZİK ŞEHRİ — Live 3D Physics Vector Layer & Monorail Photogate Speed Trap
 * Toggled cleanly via `Fizik Katmanı (L)` — overlays diegetic 3D physics visuals onto the living city:
 * 1. Monorail kinematics: live tangent velocity vector (v) & inward centripetal acceleration vector (ac)
 * 2. Wind velocity vector field (InstancedMesh arrows) flowing across the campus & wind turbines,
 *    dynamically scaling length & color (cyan -> amber -> red) with live wind speed (m/s)
 * 3. Buoyancy (Fk up) & Gravity (G down) balanced force vectors riding above cruising Aegean boats
 * 4. Wave Pool wavelength bracket (λ) & propagation vector scaling live with Wave Frequency
 * 5. Monorail Laser Photogate Speed Trap (Gate A -> Gate B) measuring real Δt & v = Δx / Δt
 * 6. Nearest Uncollected Holocard Waypoint Pillar for effortless open-world navigation
 */

function makeArrowGeometry(THREE) {
  // Single lightweight merged-style group helper or reusable shaft + head
  const shaft = new THREE.CylinderGeometry(0.28, 0.28, 1.0, 8);
  shaft.translate(0, 0.5, 0);
  const head = new THREE.ConeGeometry(0.75, 1.6, 10);
  head.translate(0, 1.8, 0);
  return { shaft, head };
}

function buildForceArrow(THREE, colorHex, disposables) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    depthTest: true
  });
  disposables.push(mat);
  const shaftGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 8);
  shaftGeo.translate(0, 0.5, 0);
  const headGeo = new THREE.ConeGeometry(0.62, 1.5, 10);
  headGeo.translate(0, 0.75, 0);
  disposables.push(shaftGeo, headGeo);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  g.add(shaft, head);
  return {
    group: g,
    shaft,
    head,
    mat,
    setLength(len) {
      const L = Math.max(0.5, len);
      shaft.scale.set(1, L, 1);
      head.position.y = L;
    }
  };
}

export function createCityPhysicsLayer(THREE, { scene, onPhotogateMeasure = null } = {}) {
  const root = new THREE.Group();
  root.name = 'CityPhysicsVectorLayer';
  root.visible = false;
  scene.add(root);

  const waypointRoot = new THREE.Group();
  waypointRoot.name = 'CityWaypointGuide';
  waypointRoot.visible = false;
  scene.add(waypointRoot);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  let enabled = false;

  // ---------------------------------------------------------------------------
  // 1. MONORAIL LIVE KINEMATICS VECTORS (v tangent cyan + ac centripetal amber)
  // ---------------------------------------------------------------------------
  const trainVelArrow = buildForceArrow(THREE, 0x22d3ee, disposables);
  const trainAccArrow = buildForceArrow(THREE, 0xf59e0b, disposables);
  const trainVecOrigin = new THREE.Group();
  trainVecOrigin.add(trainVelArrow.group, trainAccArrow.group);
  root.add(trainVecOrigin);

  // ---------------------------------------------------------------------------
  // 2. INSTANCED 3D WIND VELOCITY VECTOR FIELD (36 Animated Streamline Arrows)
  // ---------------------------------------------------------------------------
  const WIND_ARROWS = 36;
  const { shaft: wShaftGeo, head: wHeadGeo } = makeArrowGeometry(THREE);
  trackGeo(wShaftGeo);
  trackGeo(wHeadGeo);
  const windMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78
  }));
  const windShaftMesh = new THREE.InstancedMesh(wShaftGeo, windMat, WIND_ARROWS);
  const windHeadMesh = new THREE.InstancedMesh(wHeadGeo, windMat, WIND_ARROWS);
  windShaftMesh.frustumCulled = false;
  windHeadMesh.frustumCulled = false;
  root.add(windShaftMesh, windHeadMesh);

  const windGrid = [];
  for (let i = 0; i < WIND_ARROWS; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    windGrid.push({
      baseX: -125 + col * 50,
      y: 26 + ((i * 7) % 18),
      z: -115 + row * 46,
      phase: i * 0.53
    });
  }

  // ---------------------------------------------------------------------------
  // 3. AEGEAN BOAT BUOYANCY (Fk ↑ emerald) & GRAVITY (G ↓ crimson) VECTORS
  // ---------------------------------------------------------------------------
  const boatForcePairs = [];
  for (let i = 0; i < 3; i++) {
    const holder = new THREE.Group();
    const fk = buildForceArrow(THREE, 0x10b981, disposables);
    fk.setLength(6.2);
    fk.group.position.set(-1.25, 2.2, 0);
    const grav = buildForceArrow(THREE, 0xef4444, disposables);
    grav.setLength(6.2);
    grav.group.rotation.z = Math.PI;
    grav.group.position.set(1.25, 8.4, 0);
    holder.add(fk.group, grav.group);
    root.add(holder);
    boatForcePairs.push({ holder, fk, grav });
  }

  // ---------------------------------------------------------------------------
  // 4. WAVE POOL LIVE WAVELENGTH (λ) & PROPAGATION DIRECTION MARKER
  // ---------------------------------------------------------------------------
  const waveGroup = new THREE.Group();
  waveGroup.position.set(-72, 6.2, 101);
  const wavePropArrow = buildForceArrow(THREE, 0x0ea5e9, disposables);
  wavePropArrow.group.rotation.z = -Math.PI / 2;
  wavePropArrow.setLength(11.5);
  const lambdaBarMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const lambdaBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1, 0.35, 0.35)), lambdaBarMat);
  lambdaBar.position.set(0, 2.6, 0);
  const tickGeo = trackGeo(new THREE.BoxGeometry(0.35, 2.2, 0.35));
  const tickL = new THREE.Mesh(tickGeo, lambdaBarMat);
  const tickR = new THREE.Mesh(tickGeo, lambdaBarMat);
  tickL.position.set(-0.5, 2.6, 0);
  tickR.position.set(0.5, 2.6, 0);
  waveGroup.add(wavePropArrow.group, lambdaBar, tickL, tickR);
  root.add(waveGroup);

  // ---------------------------------------------------------------------------
  // 5. MONORAIL LASER PHOTOGATE SPEED TRAP (Gate A & Gate B snapped to track)
  // ---------------------------------------------------------------------------
  const gateAMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }));
  const gateBMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }));
  const gateGeo = trackGeo(new THREE.TorusGeometry(6.4, 0.24, 8, 28, Math.PI));
  const gateA = new THREE.Mesh(gateGeo, gateAMat);
  const gateB = new THREE.Mesh(gateGeo, gateBMat);
  // Default coordinates overridden on first update via campus.sampleTrack()
  const gateAPos = new THREE.Vector3(-44, 11.2, 82);
  const gateBPos = new THREE.Vector3(44, 11.2, 82);
  gateA.position.copy(gateAPos);
  gateA.rotation.y = Math.PI * 0.5;
  gateB.position.copy(gateBPos);
  gateB.rotation.y = Math.PI * 0.5;
  root.add(gateA, gateB);
  let gatesSnapped = false, sA, sB, lastDistance, lastTime;

  const trapState = {
    armed: false,
    tStart: 0,
    flashA: 0,
    flashB: 0,
    lastMeasuredMs: null,
    lastDtSec: null,
    lastCentripetalMs2: null,
    gateSpanM: 100
  };

  // ---------------------------------------------------------------------------
  // 6. NEAREST HOLOCARD WAYPOINT BEACON (Independent of Physics Layer toggle)
  // ---------------------------------------------------------------------------
  const wpMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  const wpBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 2.8, 68, 16, 1, true)), wpMat);
  wpBeam.position.y = 34;
  const wpRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.2, 0.28, 8, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 }))
  );
  wpRing.rotation.x = Math.PI / 2;
  wpRing.position.y = 14;
  waypointRoot.add(wpBeam, wpRing);
  let waypointTimer = 0;

  function showWaypoint(posArr, durationSec = 10) {
    if (!posArr) {
      waypointRoot.visible = false;
      waypointTimer = 0;
      return;
    }
    waypointRoot.position.set(posArr[0], 3.5, posArr[2]);
    waypointRoot.visible = true;
    waypointTimer = Math.max(2, durationSec);
  }

  function setEnabled(next) {
    if (!next) { lastDistance = undefined; trapState.armed = false; }
    enabled = Boolean(next);
    root.visible = enabled;
    return enabled;
  }

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const tmpInward = new THREE.Vector3();
  const tmpBoatPos = new THREE.Vector3();
  const colLow = new THREE.Color(0x38bdf8);
  const colMid = new THREE.Color(0xf59e0b);
  const colHigh = new THREE.Color(0xef4444);

  function update(dt, elapsed, { campus, windEff = 1, direction = 1, gravity = 10, reduced = false } = {}) {
    // Update waypoint timer even when physics layer is off
    if (waypointRoot.visible) {
      waypointTimer -= dt;
      if (waypointTimer <= 0) {
        waypointRoot.visible = false;
      } else if (!reduced) {
        wpRing.position.y = 12 + Math.sin(elapsed * 4.2) * 2.4;
        wpRing.rotation.z = elapsed * 2.2;
        wpMat.opacity = Math.min(0.62, waypointTimer * 0.25) * (0.72 + 0.28 * Math.sin(elapsed * 5.0));
      }
    }

    if (!enabled || !campus) return;

    // 1. Live Monorail tangent velocity & centripetal acceleration vectors
    const tr = campus.getTrainTelemetry?.();
    if (!gatesSnapped && tr?.trackLength > 120 && typeof campus.sampleTrack === 'function') {
      // Find the southernmost track point (max z) and place Gate A & B ±50 m around it
      const totalL = tr.trackLength;
      let bestS = 0;
      let bestZ = -Infinity;
      const pTmp = new THREE.Vector3();
      const tTmp = new THREE.Vector3();
      for (let i = 0; i < 64; i++) {
        const sProbe = (i / 64) * totalL;
        campus.sampleTrack(sProbe, pTmp, tTmp);
        if (pTmp.z > bestZ) {
          bestZ = pTmp.z;
          bestS = sProbe;
        }
      }
      const halfSpan = Math.min(55, Math.round(totalL * 0.08));
      trapState.gateSpanM = halfSpan * 2;
      sA = (bestS - halfSpan + totalL) % totalL;
      sB = (bestS + halfSpan) % totalL;
      campus.sampleTrack(sA, gateAPos, tTmp);
      gateA.position.set(gateAPos.x, gateAPos.y - 1.2, gateAPos.z);
      gateA.rotation.set(0, Math.atan2(tTmp.x, tTmp.z), 0);
      campus.sampleTrack(sB, gateBPos, tTmp);
      gateB.position.set(gateBPos.x, gateBPos.y - 1.2, gateBPos.z);
      gateB.rotation.set(0, Math.atan2(tTmp.x, tTmp.z), 0);
      gatesSnapped = true;
    }

    if (tr?.pos && tr?.tangent) {
      trainVecOrigin.visible = true;
      trainVecOrigin.position.copy(tr.pos);
      trainVecOrigin.position.y += 4.2;

      tmpDir.copy(tr.tangent).normalize();
      trainVelArrow.group.quaternion.setFromUnitVectors(upVec, tmpDir);
      trainVelArrow.setLength(4.0 + tr.speedMs * 0.65);

      trainVelArrow.group.visible = tr.speedMs > 0;
      trainAccArrow.group.visible = tr.acceleration > 0.01;
      if (trainAccArrow.group.visible) {
        tmpInward.set(-tmpDir.z, 0, tmpDir.x).normalize().multiplyScalar(Math.sign(tr.curvature));
        trainAccArrow.group.quaternion.setFromUnitVectors(upVec, tmpInward);
        trainAccArrow.setLength(Math.min(20, 2 + tr.acceleration));
      }
      if (tr.speedMs < 0.1 || (lastDistance !== undefined && tr.distance < lastDistance)) {
        trapState.armed = false;
      }
      const timeA = crossing(lastDistance, tr.distance, sA, tr.trackLength, lastTime, elapsed);
      const timeB = crossing(lastDistance, tr.distance, sB, tr.trackLength, lastTime, elapsed);
      lastDistance = tr.distance;
      lastTime = elapsed;
      if (timeA !== null && tr.speedMs >= 0.1) {
        trapState.armed = true;
        trapState.tStart = timeA;
        trapState.flashA = 1;
      }
      if (trapState.armed && timeB !== null && timeB > trapState.tStart) {
        const duration = timeB - trapState.tStart;
        trapState.armed = false;
        trapState.flashB = 1;
        trapState.lastDtSec = +duration.toFixed(2);
        trapState.lastMeasuredMs = +(trapState.gateSpanM / duration).toFixed(1);
        trapState.lastCentripetalMs2 = +tr.acceleration.toFixed(2);
        onPhotogateMeasure?.({
          dtSec: trapState.lastDtSec, speedMs: trapState.lastMeasuredMs,
          centripetalMs2: trapState.lastCentripetalMs2, spanM: trapState.gateSpanM
        });
      }
    } else {
      trainVecOrigin.visible = false;
    }

    // Photogate color flash decay
    trapState.flashA = Math.max(0, trapState.flashA - dt * 1.4);
    trapState.flashB = Math.max(0, trapState.flashB - dt * 1.4);
    gateAMat.color.setHex(trapState.flashA > 0.05 ? 0x10b981 : (trapState.armed ? 0xfbbf24 : 0x38bdf8));
    gateBMat.color.setHex(trapState.flashB > 0.05 ? 0x10b981 : (trapState.armed ? 0xf59e0b : 0x38bdf8));

    // 2. Wind Vector Field color & streamline drift
    const windNorm = Math.max(0, Math.min(1, (windEff - 0.5) / 2.2));
    if (windNorm < 0.5) windMat.color.copy(colLow).lerp(colMid, windNorm * 2);
    else windMat.color.copy(colMid).lerp(colHigh, (windNorm - 0.5) * 2);

    const arrowLen = 4.5 + windEff * 5.2;
    for (let i = 0; i < WIND_ARROWS; i++) {
      const wg = windGrid[i];
      const drift = reduced ? 0 : ((elapsed * (11 * windEff) + wg.phase * 18) % 50) - 25;
      const x = wg.baseX + drift*direction;
      const y = wg.y + (reduced ? 0 : Math.sin(elapsed * 1.8 + wg.phase) * 1.1);
      dummy.position.set(x, y, wg.z);
      dummy.rotation.set(0, 0, -direction*Math.PI / 2);
      dummy.scale.set(1, arrowLen, 1);
      dummy.updateMatrix();
      windShaftMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + direction*arrowLen, y, wg.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      windHeadMesh.setMatrixAt(i, dummy.matrix);
    }
    windShaftMesh.instanceMatrix.needsUpdate = true;
    windHeadMesh.instanceMatrix.needsUpdate = true;

    // 3. Cruising boat Buoyancy (Fk) & Weight (G) force vectors scaled by local gravity g
    const boatForceLen = 6.2 * Math.max(0.22, Math.min(1.5, (Number(gravity) || 10) / 10));
    for (let i = 0; i < boatForcePairs.length; i++) {
      const boat = campus.getCruiser?.(i);
      const pair = boatForcePairs[i];
      if (!boat) {
        pair.holder.visible = false;
        continue;
      }
      pair.holder.visible = true;
      pair.fk.setLength(boatForceLen);
      pair.grav.setLength(boatForceLen);
      pair.grav.group.position.y = 2.2 + boatForceLen;
      boat.getWorldPosition(tmpBoatPos);
      pair.holder.position.copy(tmpBoatPos);
    }

    // 4. Wave Pool wavelength bracket matched to ege_campus_scene wave phase (k = 27.5 * wFreq across ~59 m pool)
    const phys = campus.getPhysicsControls?.();
    const wFreq = Math.max(0.4, phys?.waveFreq || 1);
    const lambdaSpan = Math.max(2, Math.min(40, (2 * Math.PI * 59) / (27.5 * wFreq)));
    lambdaBar.scale.x = lambdaSpan;
    tickL.position.x = -lambdaSpan * 0.5;
    tickR.position.x = lambdaSpan * 0.5;
  }

  return {
    root,
    setEnabled,
    isEnabled: () => enabled,
    showWaypoint,
    getTrapStats: () => ({ ...trapState }),
    update,
    dispose() {
      scene.remove(root, waypointRoot);
      for (const d of disposables) d?.dispose?.();
      disposables.length = 0;
    }
  };
}
