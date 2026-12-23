import { quayEast } from './district_layout.js';
import { createMotion, cityWalls, sweep, PROFILES } from './city_motion.js';
/**
 * TYMM FİZİK ŞEHRİ — Cinemachine-Style Camera Rig
 * Implements frame-rate-independent exponential smoothing, curved Bezier arc fly-bys,
 * Walk Mode (WASD + drag-look + touch joystick + proximity gate sensor),
 * Drone Free-Fly + Gamepad API, Monorail / Boat ride-along cameras, and trauma micro-shake.
 */

export const CAMERA_MODES = Object.freeze({
  ORBIT: 'orbit',
  WALK: 'walk',
  DRONE: 'drone',
  TRAIN: 'train',
  BOAT: 'boat'
});

const WALK_EYE_HEIGHT = 5.45;


const DRONE_SPEED = 58;
const CAMPUS_BOUNDS = Object.freeze({ minX: -205, maxX: quayEast, minZ: -215, maxZ: 175 });

export function createCityCameraRig(THREE, {
  camera,
  controls,
  canvasEl,
  destinations = [],
  getCampus = () => null,
  prefersReducedMotion = () => false,
  onModeChange = null,
  onNearbyChange = null,
  onFootstep = null,
  onWalkVisit = null
} = {}) {
  let mode = CAMERA_MODES.ORBIT;
  let trainView = 'chase'; // 'chase' | 'pov'
  let walkYaw = 0.08;
  let walkPitch = -0.06;
  let walkBobPhase = 0;
  let lastStepSin = 0;
  let walkMovedDist = 0, wheelDistance = 0;
  const walls = cityWalls(destinations);
  const fixedCount=walls.length;
  let terrain;
  function placeOnLand(){
    if(!terrain||walkPos.x>=188)return;
    const [x,z]=terrain.safeStart(walkPos.x,walkPos.z);
    walkPos.x=x;walkPos.z=z;
  }
  const motion = createMotion(walls);
  let third = false, vehicle = 0, gravity = 10, color = 0xf27438;
  let friction = .7, brakeHeld = false, freeLook = 0;
  function leap() {
    if (mode === CAMERA_MODES.WALK && !vehicle) motion.leap();
  }
  function resetMotion() {
    freeLook = 0;
    brakeHeld = false;
    motion.reset(walkPos.x, walkPos.z, walkYaw);
  }
  function turn(delta) {
    if (vehicle && mode === CAMERA_MODES.WALK) {
      freeLook = Math.max(-2.7, Math.min(2.7, freeLook + delta));
    } else walkYaw += delta;
  }
  const visitedWalkIds = new Set();

  // Pointer-look state for Walk & Drone modes
  let draggingLook = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lookPointerId = null;

  // Keyboard & virtual joystick input state
  const keys = new Set();
  const joy = { x: 0, y: 0, active: false };

  // Trauma-based micro-shake (game-feel pattern)
  let trauma = 0;
  let shakeTime = 0;

  // Curved Bezier arc transition state
  const arc = {
    active: false,
    t: 0,
    dur: 1.05,
    startPos: new THREE.Vector3(),
    ctrlPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
    startFov: 22,
    endFov: 22
  };

  // Reusable zero-GC temporaries
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpC = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpDesiredPos = new THREE.Vector3();
  const tmpDesiredTarget = new THREE.Vector3();
  const smoothTarget = new THREE.Vector3();
  const smoothPos = new THREE.Vector3();
  const walkPos = new THREE.Vector3(-82, WALK_EYE_HEIGHT, -62);
  const dronePos = new THREE.Vector3(0, 62, 130);
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  let nearbyDest = null;
  let followInitialized = false;

  function expAlpha(rate, dt) {
    return 1 - Math.exp(-Math.max(0.01, rate) * Math.max(0, dt));
  }

  function clampToCampus(vec, minY = WALK_EYE_HEIGHT, maxY = 260) {
    vec.x = Math.max(CAMPUS_BOUNDS.minX, Math.min(CAMPUS_BOUNDS.maxX, vec.x));
    vec.z = Math.max(CAMPUS_BOUNDS.minZ, Math.min(CAMPUS_BOUNDS.maxZ, vec.z));
    vec.y = Math.max(minY, Math.min(maxY, vec.y));
    return vec;
  }

  function addTrauma(amount = 0.25) {
    if (prefersReducedMotion()) return;
    trauma = Math.min(1, trauma + Math.max(0, amount));
  }

  function cancelTransition() {
    arc.active = false;
  }

  function flyTo(targetPosArr, lookAtArr, targetFov = null, dur = 1.05) {
    if (!camera || !controls) return;
    if (mode !== CAMERA_MODES.ORBIT) {
      setMode(CAMERA_MODES.ORBIT, { silentSnap: true });
    }
    const reduced = prefersReducedMotion();
    if (reduced || dur <= 0) {
      arc.active = false;
      camera.position.set(targetPosArr[0], targetPosArr[1], targetPosArr[2]);
      controls.target.set(lookAtArr[0], lookAtArr[1], lookAtArr[2]);
      if (Number.isFinite(targetFov)) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      controls.update();
      return;
    }

    arc.startPos.copy(camera.position);
    arc.endPos.set(targetPosArr[0], targetPosArr[1], targetPosArr[2]);
    arc.startTarget.copy(controls.target);
    arc.endTarget.set(lookAtArr[0], lookAtArr[1], lookAtArr[2]);
    arc.startFov = camera.fov;
    arc.endFov = Number.isFinite(targetFov) ? targetFov : camera.fov;

    // Scenic Bezier arc lift scales with travel distance so flights glide over buildings
    const travelDist = arc.startPos.distanceTo(arc.endPos);
    const arcLift = Math.min(72, Math.max(4, travelDist * 0.19));
    arc.ctrlPos.addVectors(arc.startPos, arc.endPos).multiplyScalar(0.5);
    arc.ctrlPos.y = Math.max(arc.startPos.y, arc.endPos.y) + arcLift * 0.62;
    arc.dur = Math.max(0.55, Math.min(1.55, dur * (0.85 + Math.min(0.65, travelDist / 520))));
    arc.t = 0;
    arc.active = true;
  }

  function resolveSpawnForDestination(destId) {
    if (!destId || destId === 'meydan') {
      // Stand on the solid south promenade of Ay Yıldız Meydanı looking north across the crescent plaza
      return { pos: [0, WALK_EYE_HEIGHT, 32], yaw: 0 };
    }
    const dest = destinations.find((d) => d.id === destId);
    if (dest?.walkSpawn) {
      return {
        pos: [dest.walkSpawn[0], Math.max(WALK_EYE_HEIGHT, dest.walkSpawn[1] + 2.2), dest.walkSpawn[2]],
        yaw: Number.isFinite(dest.walkYaw) ? dest.walkYaw : 0.08
      };
    }
    return { pos: [0, WALK_EYE_HEIGHT, 32], yaw: 0 };
  }

  function setMode(nextMode, { destinationId = null, silentSnap = false } = {}) {
    const targetMode = Object.values(CAMERA_MODES).includes(nextMode) ? nextMode : CAMERA_MODES.ORBIT;
    const prevMode = mode;
    if (targetMode === prevMode && !destinationId) return mode;

    mode = targetMode;
    arc.active = false;
    followInitialized = false;
    draggingLook = false;
    lookPointerId = null;

    if (controls) {
      controls.enabled = mode === CAMERA_MODES.ORBIT;
    }

    if (mode !== CAMERA_MODES.WALK && mode !== CAMERA_MODES.DRONE && nearbyDest) {
      nearbyDest = null;
      onNearbyChange?.(null);
    }

    if (mode === CAMERA_MODES.WALK) {
      const spawn = resolveSpawnForDestination(destinationId);
      walkPos.set(spawn.pos[0], WALK_EYE_HEIGHT, spawn.pos[2]);
      placeOnLand();
      walkYaw = spawn.yaw;
      walkPitch = -0.04;
      walkBobPhase = 0;
      resetMotion();
      if (camera) {
        camera.fov = 56;
        camera.updateProjectionMatrix();
        camera.position.copy(walkPos);
        euler.set(walkPitch - (mode === CAMERA_MODES.WALK && third ? .27 : 0), walkYaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);
      }
      if (controls) {
        tmpFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
        controls.target.copy(walkPos).addScaledVector(tmpFwd, 18);
      }
    } else if (mode === CAMERA_MODES.DRONE) {
      if (camera) {
        dronePos.copy(camera.position);
        clampToCampus(dronePos, 10, 240);
        if (dronePos.y > 140) dronePos.y = 58;
        camera.fov = 52;
        camera.updateProjectionMatrix();
        // Preserve current camera facing direction
        euler.setFromQuaternion(camera.quaternion, 'YXZ');
        walkYaw = euler.y;
        walkPitch = Math.max(-1.15, Math.min(0.65, euler.x));
      }
    } else if (mode === CAMERA_MODES.TRAIN || mode === CAMERA_MODES.BOAT) {
      if (camera) {
        camera.fov = mode === CAMERA_MODES.TRAIN && trainView === 'pov' ? 54 : 44;
        camera.updateProjectionMatrix();
      }
    } else if (mode === CAMERA_MODES.ORBIT) {
      if (nearbyDest) {
        nearbyDest = null;
        onNearbyChange?.(null);
      }
      if (!silentSnap && camera && controls) {
        if (camera.fov > 36) {
          camera.fov = 26;
          camera.updateProjectionMatrix();
        }
        // Pull back gently if exiting ground-level walk
        if (prevMode === CAMERA_MODES.WALK) {
          tmpFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
          controls.target.copy(walkPos).addScaledVector(tmpFwd, 24);
          controls.target.y = 6;
          camera.position.set(walkPos.x - tmpFwd.x * 46, 36, walkPos.z - tmpFwd.z * 46);
        }
        controls.update();
      }
    }

    onModeChange?.(mode, prevMode);
    return mode;
  }

  function toggleTrainView() {
    trainView = trainView === 'chase' ? 'pov' : 'chase';
    if (mode === CAMERA_MODES.TRAIN && camera) {
      camera.fov = trainView === 'pov' ? 54 : 44;
      camera.updateProjectionMatrix();
    }
    return trainView;
  }

  function setJoystick(x, y, active = true) {
    joy.x = Math.max(-1, Math.min(1, Number(x) || 0));
    joy.y = Math.max(-1, Math.min(1, Number(y) || 0));
    joy.active = Boolean(active);
  }

  function readGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    const pads = navigator.getGamepads();
    if (!pads) return null;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (!p || !p.connected) continue;
      const dz = (v) => (Math.abs(v) > 0.14 ? v : 0);
      return {
        moveX: dz(p.axes[0] || 0),
        moveY: dz(p.axes[1] || 0),
        lookX: dz(p.axes[2] || 0),
        lookY: dz(p.axes[3] || 0),
        up: (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0),
        sprint: Boolean(p.buttons[0]?.pressed || p.buttons[10]?.pressed)
      };
    }
    return null;
  }

  function updateProximity() {
    if (mode !== CAMERA_MODES.WALK && mode !== CAMERA_MODES.DRONE) {
      if (nearbyDest) {
        nearbyDest = null;
        onNearbyChange?.(null);
      }
      return;
    }
    const pos = mode === CAMERA_MODES.WALK ? walkPos : dronePos;
    let best = null;
    let bestDistSq = 44 * 44;
    for (let i = 0; i < destinations.length; i++) {
      const d = destinations[i];
      const sp = d.walkSpawn || d.pos;
      if (!sp) continue;
      const dx = pos.x - sp[0];
      const dz = pos.z - sp[2];
      const dSq = dx * dx + dz * dz;
      const pDx = pos.x - d.pos[0];
      const pDz = pos.z - d.pos[2];
      const minSq = Math.min(dSq, pDx * pDx + pDz * pDz);
      if (minSq < bestDistSq) {
        bestDistSq = minSq;
        best = d;
      }
    }
    if (best !== nearbyDest) {
      nearbyDest = best;
      onNearbyChange?.(nearbyDest, best ? Math.round(Math.sqrt(bestDistSq)) : Infinity);
      if (best && mode === CAMERA_MODES.WALK && !visitedWalkIds.has(best.id)) {
        visitedWalkIds.add(best.id);
        onWalkVisit?.(best, visitedWalkIds.size);
      }
    }
  }

  function applyShake(dt) {
    if (trauma <= 0.001 || prefersReducedMotion() || !camera) {
      trauma = 0;
      return;
    }
    trauma = Math.max(0, trauma - 1.35 * dt);
    shakeTime += dt * 34;
    const amp = trauma * trauma * 0.55;
    camera.position.x += Math.sin(shakeTime * 1.7) * amp;
    camera.position.y += Math.cos(shakeTime * 2.3) * amp * 0.7;
    camera.position.z += Math.sin(shakeTime * 1.3) * amp * 0.6;
  }

  function update(dt, elapsed, simulationDt = dt) {
    if (!camera) return;
    const reduced = prefersReducedMotion();
    const gp = readGamepad();
    const campus = getCampus?.();

    if (mode === CAMERA_MODES.ORBIT) {
      if (arc.active && controls) {
        arc.t = Math.min(1, arc.t + dt / arc.dur);
        // Smoothstep-quintic ease out
        const u = arc.t;
        const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const inv = 1 - e;
        // Quadratic Bezier curve: (1-e)^2*P0 + 2*(1-e)*e*Pctrl + e^2*P1
        camera.position.set(
          inv * inv * arc.startPos.x + 2 * inv * e * arc.ctrlPos.x + e * e * arc.endPos.x,
          inv * inv * arc.startPos.y + 2 * inv * e * arc.ctrlPos.y + e * e * arc.endPos.y,
          inv * inv * arc.startPos.z + 2 * inv * e * arc.ctrlPos.z + e * e * arc.endPos.z
        );
        controls.target.lerpVectors(arc.startTarget, arc.endTarget, e);
        if (Math.abs(arc.endFov - arc.startFov) > 0.001) {
          camera.fov = arc.startFov + (arc.endFov - arc.startFov) * e;
          camera.updateProjectionMatrix();
        }
        if (arc.t >= 1) arc.active = false;
      }

      // Optional WASD / Gamepad gentle pan in orbit mode when not typing
      if (controls && !arc.active) {
        const panFwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (gp?.moveY || 0);
        const panSide = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + (gp?.moveX || 0);
        if (Math.abs(panFwd) > 0.01 || Math.abs(panSide) > 0.01) {
          camera.getWorldDirection(tmpFwd);
          tmpFwd.y = 0;
          if (tmpFwd.lengthSq() > 1e-4) tmpFwd.normalize();
          tmpRight.crossVectors(tmpFwd, tmpUp).normalize();
          const dist = Math.max(30, camera.position.distanceTo(controls.target));
          const speed = dist * 0.42 * dt;
          tmpA.set(0, 0, 0).addScaledVector(tmpFwd, panFwd * speed).addScaledVector(tmpRight, panSide * speed);
          controls.target.add(tmpA);
          camera.position.add(tmpA);
          clampToCampus(controls.target, 0, 80);
        }
        controls.update();

        // Tighten directional shadow map around focused campus area when zoomed in
        if (campus?.focusShadowTarget) {
          const camDist = camera.position.distanceTo(controls.target);
          const span = camDist < 140 ? 95 : (camDist < 280 ? 150 : 220);
          campus.focusShadowTarget(controls.target, span);
        }
      }
    } else if (mode === CAMERA_MODES.WALK || mode === CAMERA_MODES.DRONE) {
      const isWalk = mode === CAMERA_MODES.WALK;
      const moveFwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
        - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
        - (joy.active ? joy.y : 0)
        - (gp?.moveY || 0);
      const moveRight = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
        - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
        + (joy.active ? joy.x : 0)
        + (gp?.moveX || 0);
      const moveVert = isWalk ? 0 : (
        (keys.has('Space') || keys.has('KeyE') ? 1 : 0)
        - (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyQ') ? 1 : 0)
        + (gp?.up || 0)
      );
      if (gp) {
        turn(-gp.lookX * 1.9 * dt);
        walkPitch = Math.max(-1.15, Math.min(0.68, walkPitch - gp.lookY * 1.45 * dt));
      }

      const sprint = (keys.has('ShiftLeft') || keys.has('ShiftRight') || gp?.sprint) && isWalk;
      const posRef = isWalk ? walkPos : dronePos;
      let bobY = 0;
      if (isWalk) {
        walls.length=fixedCount;
        terrain?.nearby(walkPos.x,walkPos.z,walls);
        const revision = motion.view.damageRevision;
        const state = motion.frame(simulationDt, {
          vehicle, sprint, gravity, mu: friction, yaw: walkYaw,
          forward: Math.max(-1, Math.min(1, moveFwd)),
          right: Math.max(-1, Math.min(1, moveRight)),
          brake: brakeHeld || keys.has('Space')
        });
        if (!reduced && state.damageRevision !== revision) addTrauma(Math.min(.35, state.impact * .022));
        const stride = Math.hypot(state.x - walkPos.x, state.z - walkPos.z);
        walkPos.set(state.x, WALK_EYE_HEIGHT, state.z);
        if (vehicle) wheelDistance += Math.sign(state.speed) * stride;
        else walkMovedDist += stride;
        if (vehicle) {
          walkYaw = state.yaw;
          if (!draggingLook && !gp?.lookX) freeLook *= Math.exp(-dt * 4);
        } else if (stride > .0001 && !state.jump) {
          walkBobPhase += stride * (sprint ? 1.9 : 2.5);
          const wave = Math.sin(walkBobPhase);
          if (!reduced) bobY = Math.abs(wave) * .095;
          if (lastStepSin >= 0 && wave < 0) onFootstep?.(sprint);
          lastStepSin = wave;
        }
      }
      const yaw = walkYaw + (isWalk ? freeLook : 0);
      tmpFwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      if (!isWalk) {
        tmpRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
        tmpA.set(0, 0, 0).addScaledVector(tmpFwd, moveFwd).addScaledVector(tmpRight, moveRight);
        if (tmpA.length() > 1) tmpA.normalize();
        dronePos.addScaledVector(tmpA, DRONE_SPEED * dt);
        dronePos.y += moveVert * DRONE_SPEED * .72 * dt;
        clampToCampus(dronePos, 9, 230);
      }
      tmpDesiredPos.copy(posRef);
      if (isWalk) {
        tmpDesiredPos.y += motion.view.jump + bobY;
        if (vehicle === 3 && !third && !reduced) tmpDesiredPos.y += motion.view.suspension.heave;
        if (third) {
          const length = (vehicle===3 ? 10.5 : 7) + Math.min(3, Math.abs(motion.view.speed) * .12);
          tmpDesiredPos.addScaledVector(tmpFwd, -length);
          tmpDesiredPos.y += 1.5 + (vehicle===3 ? 1.8 : vehicle ? 1 : 0);
        }
      }
      if (isWalk && !third) camera.position.copy(tmpDesiredPos);
      else camera.position.lerp(tmpDesiredPos, expAlpha(14, dt));
      if (isWalk && third) {
        // Test the smoothed arm too, so rotating around a corner cannot clip a wall.
        const dx = camera.position.x - walkPos.x, dz = camera.position.z - walkPos.z;
        const hit = sweep(walkPos.x, walkPos.z, dx, dz, .32, walls);
        if (hit.t < 1) {
          const arm = Math.max(0, hit.t - .06);
          const eye = walkPos.y + motion.view.jump;
          camera.position.set(walkPos.x + dx * arm, eye + (camera.position.y - eye) * arm, walkPos.z + dz * arm);
        }
      }
      euler.set(walkPitch - (isWalk && third ? (vehicle===3?.325:.27) : 0), yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);
      if (controls) {
        tmpC.set(0, 0, -1).applyQuaternion(camera.quaternion);
        controls.target.copy(camera.position).addScaledVector(tmpC, 22);
      }
      campus?.focusShadowTarget?.(posRef, isWalk ? 85 : 130);
      updateProximity();
    } else if (mode === CAMERA_MODES.TRAIN) {
      const lead = campus?.getTrainLeadCar?.();
      const tel = campus?.getTrainTelemetry?.();
      if (lead && tel?.tangent) {
        lead.getWorldPosition(tmpA);
        tmpB.copy(tel.tangent).normalize();
        if (trainView === 'pov') {
          tmpDesiredPos.copy(tmpA).addScaledVector(tmpB, 3.6);
          tmpDesiredPos.y += 2.35;
          tmpDesiredTarget.copy(tmpA).addScaledVector(tmpB, 34);
          tmpDesiredTarget.y += 1.5;
        } else {
          // Scenic chase cam slightly elevated and offset right
          tmpRight.crossVectors(tmpB, tmpUp).normalize();
          tmpDesiredPos.copy(tmpA)
            .addScaledVector(tmpB, -24)
            .addScaledVector(tmpRight, 8.5);
          tmpDesiredPos.y += 11.5;
          tmpDesiredTarget.copy(tmpA).addScaledVector(tmpB, 14);
          tmpDesiredTarget.y += 1.2;
        }
        if (!followInitialized) {
          smoothPos.copy(tmpDesiredPos);
          smoothTarget.copy(tmpDesiredTarget);
          followInitialized = true;
        } else {
          const aPos = expAlpha(trainView === 'pov' ? 12 : 5.5, dt);
          const aTgt = expAlpha(trainView === 'pov' ? 14 : 7.5, dt);
          smoothPos.lerp(tmpDesiredPos, aPos);
          smoothTarget.lerp(tmpDesiredTarget, aTgt);
        }
        camera.position.copy(smoothPos);
        camera.lookAt(smoothTarget);
        if (controls) controls.target.copy(smoothTarget);
        campus?.focusShadowTarget?.(tmpA, 115);
      }
    } else if (mode === CAMERA_MODES.BOAT) {
      const boat = campus?.getCruiser?.(0);
      if (boat) {
        boat.getWorldPosition(tmpA);
        // Cruiser faces +X in local space based on atan2(-tan.z, tan.x)
        const yaw = boat.rotation.y || 0;
        tmpFwd.set(Math.cos(yaw), 0, -Math.sin(yaw));
        tmpRight.crossVectors(tmpFwd, tmpUp).normalize();
        const sway = reduced ? 0 : Math.sin(elapsed * 1.4) * 0.35;
        tmpDesiredPos.copy(tmpA)
          .addScaledVector(tmpFwd, -26)
          .addScaledVector(tmpRight, 9.5);
        tmpDesiredPos.y = Math.max(6.8, tmpA.y + 8.8 + sway);
        tmpDesiredTarget.copy(tmpA).addScaledVector(tmpFwd, 18);
        tmpDesiredTarget.y = tmpA.y + 2.8;
        if (!followInitialized) {
          smoothPos.copy(tmpDesiredPos);
          smoothTarget.copy(tmpDesiredTarget);
          followInitialized = true;
        } else {
          smoothPos.lerp(tmpDesiredPos, expAlpha(4.8, dt));
          smoothTarget.lerp(tmpDesiredTarget, expAlpha(6.2, dt));
        }
        camera.position.copy(smoothPos);
        camera.lookAt(smoothTarget);
        if (controls) controls.target.copy(smoothTarget);
        campus?.focusShadowTarget?.(tmpA, 145);
      }
    }

    applyShake(dt);
  }

  // Event bindings for Walk / Drone look & movement
  function onPointerDown(e) {
    if (mode !== CAMERA_MODES.WALK && mode !== CAMERA_MODES.DRONE) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    draggingLook = true;
    lookPointerId = e.pointerId;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  }

  function onPointerMove(e) {
    if (!draggingLook || e.pointerId !== lookPointerId) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    const sens = mode === CAMERA_MODES.WALK ? 0.0046 : 0.0042;
    turn(-dx * sens);
    walkPitch = Math.max(-1.12, Math.min(0.68, walkPitch - dy * sens));
  }

  function onPointerUp(e) {
    if (e.pointerId === lookPointerId) {
      draggingLook = false;
      lookPointerId = null;
    }
  }

  function onKeyDown(e) {
    const tag = e.target?.tagName;
    if (e.target?.closest?.('dialog[open]') || e.target?.isContentEditable) return;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space' && mode === CAMERA_MODES.WALK && !e.repeat && tag !== 'BUTTON') {
      e.preventDefault();
      leap();
    }
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onBlur() {
    keys.clear();
    brakeHeld = joy.active = false;
    draggingLook = false;
    lookPointerId = null;
  }

  if (canvasEl) {
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove, { passive: true });
    canvasEl.addEventListener('pointerup', onPointerUp, { passive: true });
    canvasEl.addEventListener('pointercancel', onPointerUp, { passive: true });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }

  return {
    CAMERA_MODES,
    flyTo,
    cancelTransition,
    setMode,
    getMode: () => mode,
    toggleTrainView,
    getTrainView: () => trainView,
    setJoystick,
    addTrauma,
    getNearbyDestination: () => nearbyDest,
    getPlayer: () => ({
      active: mode === CAMERA_MODES.WALK, visible: mode === CAMERA_MODES.WALK && third,
      pos: walkPos, yaw: walkYaw, phase: walkBobPhase, jump: motion.view.jump, vehicle, color,
      speed: motion.view.speed, steer: motion.view.steer, braking: motion.view.braking,
      suspension: motion.view.suspension, damage: motion.view.damage, damageRevision: motion.view.damageRevision,
      contact:motion.view.contact, slip: motion.view.slip, impact: motion.view.impact, radius: PROFILES[vehicle].radius,
      distance: vehicle ? wheelDistance : walkMovedDist
    }),
    setTerrain: nav=>{
      terrain=nav;
      if(mode===CAMERA_MODES.WALK){placeOnLand();resetMotion();}
    },
    setRoadConditions: mu => { if (Number.isFinite(mu)) friction = Math.max(.01, Math.min(2, mu)); },
    repairCar: () => vehicle === 3 && motion.repair(),
    setDynamicObstacles: motion.obstacles,
    setBrake: held => { brakeHeld = Boolean(held); },
    setGravity: value => { gravity=value; },
    setColor: value => { color=value; },
    toggleView: () => (third=!third),
    leap,
    cycleVehicle: () => { vehicle=(vehicle+1)%4; third=true; resetMotion(); return vehicle; },
    moveTo: (x,z,yaw=0) => {
      setMode(CAMERA_MODES.WALK);
      walkPos.set(x,WALK_EYE_HEIGHT,z);
      walkYaw=yaw;
      walkPitch=-.04;
      resetMotion();
      camera.position.copy(walkPos);
    },
    getWalkStats: () => ({ movedMeters: Math.round(walkMovedDist), visitedCount: visitedWalkIds.size }),
    isTransitioning: () => arc.active,
    update,
    dispose() {
      keys.clear();
      if (canvasEl) {
        canvasEl.removeEventListener('pointerdown', onPointerDown);
        canvasEl.removeEventListener('pointermove', onPointerMove);
        canvasEl.removeEventListener('pointerup', onPointerUp);
        canvasEl.removeEventListener('pointercancel', onPointerUp);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      }
    }
  };
}
