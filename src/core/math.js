/**
 * TYMM Fizik Laboratuvarı v2 — Exact Scientific Math & Physics Solver Core
 * Pure ES Module, zero dependencies, SI units throughout.
 */

export const CONST = Object.freeze({
  g: 10.0,         // m/s² (MEB/TYMM simplified gravity; gerçek Dünya ortalaması ≈ 9,81 m/s²)
  g10: 10.0,       // m/s² (MEB simplified)
  G: 6.6743e-11,   // N·m²/kg²
  c: 3.0e8,        // m/s (MEB lise sadeleştirmesi; gerçek değer 2,9979×10⁸ m/s)
  c_sound_air: 343, // m/s in air near 20 °C
  k_e: 9.0e9,      // N·m²/C² (MEB lise sadeleştirmesi; gerçek değer ≈ 8,988×10⁹)
  eps0: 8.8541878e-12,
  mu0: 4 * Math.PI * 1e-7,
  e: 1.6e-19,      // C (MEB lise sadeleştirmesi; gerçek değer ≈ 1,602×10⁻¹⁹ C)
  h: 6.62607015e-34,  // J·s
  h_eV: 4.135667696e-15, // eV·s
  hc_eVnm: 1240,         // eV·nm (MEB lise sadeleştirmesi; gerçek değer ≈ 1239,84 eV·nm)
  m_e: 9.1093837e-31,    // kg
  m_p: 1.6726219e-27,    // kg
  k_B: 1.380649e-23,     // J/K
  R_gas: 8.3144626,      // J/(mol·K)
  P_atm: 101325,         // Pa
  rho_water: 1000,       // kg/m³
  rho_hg: 13600,         // kg/m³
  c_water: 4184          // J/(kg·K)
});

// Open U-tube. Heights in cm relative to the interface, gauge pressures in kPa.
export function uTubeBalance({ h1, rho1, rho2, refY = 0 }) {
  const h2 = h1 * rho1 / rho2;
  const scale = CONST.g / 100000;
  // Below the interface (refY < 0), both arms contain the continuous bottom liquid (rho2).
  const pLeft = refY < 0
    ? (rho1 * h1 + rho2 * (-refY)) * scale
    : rho1 * Math.max(0, h1 - refY) * scale;
  const pRight = refY <= 0 ? pLeft : rho2 * Math.max(0, h2 - refY) * scale;
  return { h2, pLeft, pRight };
}

// Prescribed surface speeds for the classroom Bernoulli model.
export function airfoilFlow({ scene, camber = 8, rhoAir = 1.2, vAir = 42 }, speed = vAir) {
  const isRoof = scene === 'roof';
  const area = isRoof ? 10 : 12;
  const vTop = speed * (1 + (isRoof ? 0.014 : 0.022) * camber);
  const vBot = isRoof ? 0 : speed * (1 - 0.008 * camber);
  // Indoor air under a roof is at static atmospheric pressure P_∞, so ΔP = ½ρ(v_top² − v_wind²).
  const deltaP = isRoof
    ? 0.5 * rhoAir * (vTop ** 2 - speed ** 2)
    : 0.5 * rhoAir * (vTop ** 2 - vBot ** 2);
  const liftGap = isRoof ? clamp((deltaP - 450) / 1400, 0, 0.35) : 0;
  return { isRoof, area, vTop, vBot, deltaP, liftGap, fLift: deltaP * area };
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function deg2rad(deg) {
  return (deg * Math.PI) / 180;
}

export function rad2deg(rad) {
  return (rad * 180) / Math.PI;
}

export function conicalPendulum({ L, omega, m }) {
  const criticalOmega = Math.sqrt(CONST.g / L);
  const orbiting = omega > criticalOmega;
  const theta = orbiting ? Math.acos(CONST.g / (omega ** 2 * L)) : 0;
  const radius = L * Math.sin(theta);
  return {
    criticalOmega,
    orbiting,
    theta,
    radius,
    tension: m * (orbiting ? omega ** 2 * L : CONST.g),
    centripetalForce: m * omega ** 2 * radius,
    period: orbiting ? 2 * Math.PI / omega : null
  };
}

export function fmt(val, decimals = 2) {
  if (!Number.isFinite(val)) return '—';
  const n = Math.abs(val) < 1e-10 ? 0 : val;
  return n.toFixed(decimals);
}

// Outside-to-outside length, including both bumpers, in metres.
export const gliderLength = mass => 0.85 + 0.1 * mass;

// Display speed on the route diagram, in model metres per animation second.
export function routeDistance(time, length) {
  return clamp(time * 22, 0, length);
}

export function sci(val, decimals = 2) {
  if (!Number.isFinite(val)) return '—';
  if (val === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(val)));
  if (Math.abs(exp) <= 2) return fmt(val, decimals);
  const mant = val / Math.pow(10, exp);
  return `${mant.toFixed(decimals)}×10^${exp}`;
}

/**
 * 4th-Order Runge-Kutta (RK4) Integrator for arbitrary state vector y[]
 * @param {number[]} y - current state array
 * @param {number} t - current time
 * @param {number} dt - timestep
 * @param {(y: number[], t: number) => number[]} deriv - derivative function dy/dt
 * @returns {number[]} next state array
 */
export function rk4Step(y, t, dt, deriv) {
  const n = y.length;
  const k1 = deriv(y, t);
  const y2 = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = deriv(y2, t + 0.5 * dt);

  const y3 = new Array(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = deriv(y3, t + 0.5 * dt);

  const y4 = new Array(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  const k4 = deriv(y4, t + dt);

  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return out;
}

/**
 * Exact Coulomb Dry Friction Solver (Static Threshold vs Kinetic Sliding)
 * Guarantees static friction never drives a stationary object backward!
 */
export function solveDryFriction(fApplied, normalForce, muS, muK, velocity) {
  const N = Math.max(0, normalForce);
  const fsMax = Math.max(0, muS) * N;
  const fkMag = Math.min(fsMax, Math.max(0, muK) * N);

  if (Math.abs(velocity) < 1e-4) {
    if (Math.abs(fApplied) <= fsMax + 1e-9) {
      return {
        isSliding: false,
        friction: -fApplied,
        fNet: 0,
        fsMax,
        fkMag
      };
    }
    const dir = Math.sign(fApplied);
    const fric = -dir * fkMag;
    return {
      isSliding: true,
      friction: fric,
      fNet: fApplied + fric,
      fsMax,
      fkMag
    };
  }

  const vDir = Math.sign(velocity);
  const fric = -vDir * fkMag;
  return {
    isSliding: true,
    friction: fric,
    fNet: fApplied + fric,
    fsMax,
    fkMag
  };
}

/**
 * Exact Snell's Law & Critical Angle Solver
 */
export function solveSnell(n1, n2, thetaIDeg) {
  const safeN1 = Math.max(1e-6, Number(n1) || 1);
  const safeN2 = Math.max(1e-6, Number(n2) || 1);
  const radI = deg2rad(clamp(thetaIDeg, 0, 90));
  const sinR = (safeN1 / safeN2) * Math.sin(radI);
  const hasCritical = safeN1 > safeN2;
  const criticalDeg = hasCritical ? rad2deg(Math.asin(safeN2 / safeN1)) : null;

  if (sinR > 1 + 1e-12) {
    return {
      isTIR: true,
      thetaRDeg: null,
      radR: null,
      criticalDeg,
      sinR
    };
  }
  const radR = Math.asin(clamp(sinR, 0, 1));
  return {
    isTIR: false,
    thetaRDeg: rad2deg(radR),
    radR,
    criticalDeg,
    sinR
  };
}

/**
 * Exact Gauss Thin Lens & Spherical Mirror Equation: 1/f = 1/do + 1/di
 * Sign convention: f > 0 for converging (concave mirror / convex lens), f < 0 for diverging
 */
export function solveOptics(f, dObj, hObj = 1) {
  if (Math.abs(dObj) < 1e-6) {
    return { atFocus: false, dImg: 0, hImg: hObj, magnification: 1, isReal: false, isInverted: false };
  }
  const denom = dObj - f;
  if (Math.abs(denom) < 1e-4) {
    return { atFocus: true, dImg: Infinity, hImg: Infinity, magnification: Infinity, isReal: false, isInverted: false };
  }
  const dImg = (f * dObj) / denom;
  const magnification = -dImg / dObj;
  const hImg = hObj * magnification;
  return {
    atFocus: false,
    dImg,
    hImg,
    magnification,
    isReal: dImg > 0,
    isInverted: magnification < 0
  };
}

/**
 * Visible spectrum wavelength (380nm - 750nm) to crisp CSS RGB color
 */
export function wavelengthToColor(nm) {
  const w = clamp(nm, 380, 750);
  let r = 0, g = 0, b = 0;
  if (w >= 380 && w < 440) { r = -(w - 440) / 60; b = 1; }
  else if (w >= 440 && w < 490) { g = (w - 440) / 50; b = 1; }
  else if (w >= 490 && w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w >= 510 && w < 580) { r = (w - 510) / 70; g = 1; }
  else if (w >= 580 && w < 645) { r = 1; g = -(w - 645) / 65; }
  else { r = 1; }
  let factor = 1.0;
  if (w < 420) factor = 0.35 + 0.65 * ((w - 380) / 40);
  else if (w > 700) factor = 0.35 + 0.65 * ((750 - w) / 50);
  const R = Math.round(255 * Math.pow(r * factor, 0.8));
  const G = Math.round(255 * Math.pow(g * factor, 0.8));
  const B = Math.round(255 * Math.pow(b * factor, 0.8));
  return `rgb(${R}, ${G}, ${B})`;
}

// Required force balance for circular motion in the bank's cross-section, per unit mass.
/** Air-core induction coil with a 0.01 m² loop and 5 Ω load. */
export function inductionCoilState(st, position = st.xMag ?? 0) {
  const width = 1.25;
  const resistance = 5;
  const profile = 1 + (position / width) ** 2;
  const phi = st.B0 * 0.01 / profile ** 1.5;
  const fluxSlope = -3 * position * st.B0 * 0.01 / (width ** 2 * profile ** 2.5);
  const velocity = st.dragActive ? (Number(st.dragVel) || 0) : (st.finished ? 0 : st.vMag);
  const emf = -st.N * fluxSlope * velocity;
  return { phi, fluxSlope, velocity, emf, current: emf / resistance,
    force: -((st.N * fluxSlope) ** 2) / resistance * velocity };
}

/** Parallel conductors with separation in centimeters and length in meters. */
export function parallelWireForces({ I1, I2, d, L }) {
  const distance = Math.max(0.02, d / 100);
  const product = I1 * I2;
  const fPerL = (CONST.mu0 * Math.abs(product)) / (2 * Math.PI * distance);
  const deflection = Math.sign(product) * clamp(Math.sqrt(fPerL * 1000) * 0.42, 0, 0.72);
  return { fPerL, totalF: fPerL * L, product, deflection };
}

/** Projectile range and flight time in the ground and translating cart frames. */
export function solveMovingProjectile(h0, vRel, angleDeg, vCart, g = CONST.g) {
  const rawCos = Math.cos(deg2rad(angleDeg));
  const vxRel = Math.abs(rawCos) < 1e-10 ? 0 : vRel * rawCos;
  const vy0 = vRel * Math.sin(deg2rad(angleDeg));
  const vxRaw = vCart + vxRel;
  const vxGround = Math.abs(vxRaw) < 1e-10 ? 0 : vxRaw;
  const tFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g;
  const xGround = vxGround * tFlight;
  const xRel = vxRel * tFlight;
  const hMax = h0 + (vy0 * vy0) / (2 * g);
  const vyImpact = vy0 - g * tFlight;
  const vImpact = Math.hypot(vxGround, vyImpact);
  return { vxRel, vxGround, vy0, tFlight, xGround, xRel, hMax, vImpact };
}

/** Cornering balance for the rolling-road aerodynamics experiment. */
export function solveRaceCar(radiusM, mu, clA, massKg) {
  const rho = 1.225;
  const g = CONST.g;
  const denom = massKg / radiusM - 0.5 * mu * rho * clA;
  const unbounded = denom <= 0;
  const vMax = unbounded ? Infinity : Math.sqrt((mu * massKg * g) / denom);
  const vNoAero = Math.sqrt(mu * g * radiusM);
  const downforceN = unbounded ? Infinity : 0.5 * rho * clA * vMax * vMax;
  const normalN = unbounded ? Infinity : massKg * g + downforceN;
  const latG = unbounded ? Infinity : (vMax * vMax) / (radiusM * g);
  return {
    unbounded,
    vMax,
    vMaxKmh: vMax * 3.6,
    vNoAero,
    vNoAeroKmh: vNoAero * 3.6,
    downforceN,
    normalN,
    latG,
    gainKmh: (vMax - vNoAero) * 3.6
  };
}

/** Horizontal pull exercise with one friction coefficient and classroom gravity. */
export function solveHorizontalPull({ mass, fPull, mu }) {
  const m = clamp(mass ?? 4, 1, 10);
  const fp = clamp(fPull ?? 32, 0, 80);
  const friction = clamp(mu ?? 0.3, 0, 0.6);
  const nForce = m * CONST.g10;
  const fMax = friction * nForce;
  const moving = fp > fMax + 1e-6;
  const fs = moving ? fMax : fp;
  const fNet = moving ? fp - fMax : 0;
  return { m, fp, mu: friction, nForce, fMax, moving, fs, fNet, acc: fNet / m };
}

/** Banked turn and paired straight-line braking distances for the driver-training exhibit. */
export function solveBankedTurn(radius, angleDeg, muS, speedKmh) {
  const g = CONST.g;
  const th = deg2rad(angleDeg);
  const sT = Math.sin(th);
  const cT = Math.cos(th);
  const v = speedKmh / 3.6;

  const vIdeal = Math.sqrt(Math.max(0, g * radius * Math.tan(th)));
  const minNum = sT - muS * cT;
  const minDen = cT + muS * sT;
  const vMin = minNum > 0 ? Math.sqrt((g * radius * minNum) / minDen) : 0;

  const maxNum = sT + muS * cT;
  const maxDen = cT - muS * sT;
  const vMax = maxDen <= 0 ? Infinity : Math.sqrt((g * radius * maxNum) / maxDen);

  const vIdealKmh = vIdeal * 3.6;
  const vMinKmh = vMin * 3.6;
  const vMaxKmh = vMax * 3.6;

  const mass = 1200; // kg temsili binek araç
  // Pozitif fReq: eğim aşağısına (viraj içine) doğru gereken sürtünme
  const fReq = mass * ((v * v / radius) * cT - g * sT);
  const nForce = mass * (g * cT + (v * v / radius) * sT);
  const fMax = muS * nForce;

  const status = v > vMax ? 'out' : v < vMin ? 'in' : 'safe';
  const muK = Math.max(0.08, muS * 0.72);
  const dAbs = (v * v) / (2 * muS * g);
  const dLocked = (v * v) / (2 * muK * g);
  const savedM = dLocked - dAbs;

  const brakingScaleM = Math.max(25, Math.ceil(dLocked / 25) * 25);
  return { v, vIdealKmh, vMinKmh, vMaxKmh, mass, fReq, nForce, fMax, status, muK, dAbs, dLocked, savedM, brakingScaleM };
}

export function bankedTurnBalance({ theta, r, v, muS }) {
  const safeR = Math.max(1e-4, Number(r) || 1);
  // Keep the bank angle away from the 90° singularity where tan(θ) and the
  // normal force bounds explode.
  const angle = deg2rad(Math.min(85, Math.max(0, Number(theta) || 0)));
  const sine = Math.sin(angle);
  const cosine = Math.cos(angle);
  const centripetal = v ** 2 / safeR;
  const normal = CONST.g * cosine + centripetal * sine;
  const requiredFriction = centripetal * cosine - CONST.g * sine;
  const frictionLimit = muS * normal;
  const minSpeed = Math.sqrt(Math.max(0, CONST.g * safeR * (sine - muS * cosine) / (cosine + muS * sine)));
  const upperDenominator = cosine - muS * sine;
  const maxSpeed = upperDenominator > 0
    ? Math.sqrt(CONST.g * safeR * (sine + muS * cosine) / upperDenominator)
    : Infinity;
  return {
    angle, sine, cosine, centripetal, normal, minSpeed, maxSpeed,
    idealSpeed: Math.sqrt(Math.max(0, CONST.g * safeR * Math.tan(angle))),
    friction: clamp(requiredFriction, -frictionLimit, frictionLimit),
    slips: v < minSpeed - 0.005 || v > maxSpeed + 0.005
  };
}

export function workbenchForces(state) {
  const rad = deg2rad(state.theta);
  const Fx = state.F * Math.cos(rad);
  const Fy = state.F * Math.sin(rad);
  const G = state.m * CONST.g;
  const N = Math.max(0, G - Fy);
  const muK = state.mu;
  const muS = muK * 1.25;
  const fr = solveDryFriction(Fx, N, muS, muK, state.v);
  return { Fx, Fy, G, N, ...fr };
}

// Steady-state relative response of the studio's damped base-excitation model.
export function baseExcitationResponse(baseAmplitude, frequency, naturalFrequency, isolated) {
  const safeNatural = Math.max(1e-9, Number(naturalFrequency) || 0);
  const ratio = (Number(frequency) || 0) / safeNatural;
  const damping = isolated ? 0.34 : 0.08;
  const baseGain = isolated ? 0.38 : 1;
  const real = 1 - ratio * ratio;
  const quadrature = 2 * damping * ratio;
  return {
    amplitude: baseAmplitude * baseGain * ratio * ratio / Math.max(1e-12, Math.hypot(real, quadrature)),
    phase: Math.atan2(quadrature, real)
  };
}

export function barometerColumn({ altitude = 0, fluidRho, tiltDeg, tempC = 15, humidity = 0 }) {
  const safeRho = Math.max(1, Number(fluidRho) || 1000);
  const safeTilt = clamp(tiltDeg ?? 0, -88.9, 88.9);
  const T = clamp(Number.isFinite(Number(tempC)) ? Number(tempC) : 15, -20, 45);
  const rh = clamp(Number.isFinite(Number(humidity)) ? Number(humidity) : 0, 0, 100);
  // Sıcaklık ve nem arttıkça hava yoğunluğu ve açık hava basıncı azalır
  const tempOffset = -(T - 15) * 140;
  const humidityDrop = (rh / 100) * 1800 * (0.4 + 0.6 * ((T + 20) / 65));
  const pSea = Math.max(85000, CONST.P_atm + tempOffset - humidityDrop);
  const pressure = pSea * Math.exp(-(Number(altitude) || 0) / 8400);
  // Deniz seviyesinde 1 atm = 76 cm Hg (Torricelli standardı; g_std ≈ 9,80665 m/s²)
  const height = 0.76 * (pressure / CONST.P_atm) * (CONST.rho_hg / safeRho);
  return { pressure, height, length: height / Math.cos(deg2rad(safeTilt)) };
}

export function waterWaveRefraction({ f, h1, h2, theta1 }) {
  // MEB / TYMM Lise dalga leğeni modeli (sığ su yaklaşımı): v = √(g·h) yalnızca derinliğe (ortama) bağlıdır;
  // frekans değiştiğinde sürat sabit kalır, dalga boyu λ = v / f ters orantılı değişir.
  const safeF = Math.max(1e-4, Number(f) || 1);
  const v1 = Math.sqrt(CONST.g * Math.max(1e-4, Number(h1) || 0.01));
  const v2 = Math.sqrt(CONST.g * Math.max(1e-4, Number(h2) || 0.01));
  return {
    v1, v2, lam1: v1 / safeF, lam2: v2 / safeF, th1: deg2rad(theta1),
    ...solveSnell(v2, v1, theta1)
  };
}

export function craneLift({ m, h, P, simT }) {
  const safeM = Math.max(1e-6, Number(m) || 1);
  const safeP = Math.max(1e-6, Number(P) || 1);
  const G = safeM * CONST.g;
  const Wtot = G * h;
  const vLift = safeP / G;
  const tTotal = Wtot / safeP;
  const yNow = Math.min(h, vLift * simT);
  return { G, Wtot, vLift, tTotal, yNow, Wnow: G * yNow };
}

export function seismicTravel({ dist, depth, vP, vS }) {
  const safeVP = Math.max(1e-6, Number(vP) || 1);
  const safeVS = Math.max(1e-6, Number(vS) || 1);
  const R = Math.hypot(dist, depth);
  const tP = R / safeVP;
  const tS = R / safeVS;
  return { R, tP, tS, dtPS: tS - tP };
}

export function seismicSignalAt(t, tP, tS) {
  const p = t - tP;
  const s = t - tS;
  const primary = p >= 0 ? 0.28 * Math.exp(-p * 0.35) * Math.sin(p * 9.5) : 0;
  const secondary = s >= 0 ? 0.85 * Math.exp(-s * 0.22) * Math.sin(s * 6.2) : 0;
  return primary + secondary;
}

export function stringPulse({ F, mu1, scenario, simT, polarity }) {
  const safeF = Math.max(1e-6, Number(F) || 1);
  const safeMu = Math.max(1e-6, Number(mu1) || 0.01);
  const isJunction = scenario === 'thin2thick' || scenario === 'thick2thin';
  const sign = polarity === 'down' ? -1 : 1;
  const v1 = Math.sqrt(safeF / safeMu);
  const v2 = isJunction ? v1 * (scenario === 'thin2thick' ? 0.5 : 2) : 0;
  const rCoef = isJunction ? (v2 - v1) / (v2 + v1) : (scenario === 'fixed' ? -1 : 1);
  const tCoef = isJunction ? 1 + rCoef : 0;
  const vw1 = v1 * 0.38;
  const vw2 = v2 * 0.38;
  const xBnd = isJunction ? 0 : 6.5;
  const xStart = -8.2;
  const tHit = (xBnd - xStart) / vw1;
  const incident = xStart + vw1 * simT;
  const reflected = xBnd - vw1 * (simT - tHit);
  const transmitted = xBnd + vw2 * (simT - tHit);
  const tCycle = (isJunction ? 18 : 29.4) / Math.max(2, vw1);
  const width = 0.85;
  const pulse = (dx, sigma) => sign * 2 * Math.exp(-0.5 * (dx / sigma) ** 2);
  const evalY = (x) => {
    if (x <= xBnd) return pulse(x - incident, width) + rCoef * pulse(x - reflected, width);
    return isJunction ? tCoef * pulse(x - transmitted, width * v2 / v1) : 0;
  };
  return { v1, v2, rCoef, tCoef, xBnd, isJunction, tCycle, evalY };
}

export function constantAcceleration({ v0, a, simT, tMax }) {
  const positionAt = t => v0 * t + 0.5 * a * t ** 2;
  const velocityAt = t => v0 + a * t;
  const stopTime = a === 0 ? null : -v0 / a;
  const turnaround = stopTime > 0 && stopTime <= tMax ? stopTime : null;
  const turnPosition = turnaround === null ? 0 : positionAt(turnaround);
  const end = positionAt(tMax);
  return {
    x: positionAt(simT), v: velocityAt(simT), positionAt, velocityAt, turnaround,
    min: Math.min(0, end, turnPosition), max: Math.max(0, end, turnPosition)
  };
}

/** Normalized intensity of a uniformly illuminated slit at phase argument beta. */
export function sincSquared(beta) {
  if (Math.abs(beta) < 1e-8) return 1;
  return (Math.sin(beta) / beta) ** 2;
}

/** Sine of the angle to a point on a flat screen, with position in mm and distance in m. */
export function screenSinTheta(positionMm, distanceM) {
  const xM = (Number(positionMm) || 0) / 1000;
  const distM = Number(distanceM) || 0;
  const hyp = Math.hypot(xM, distM);
  return hyp < 1e-12 ? 0 : xM / hyp;
}

/** Equal heat dose, limited to the first sample reaching its liquid-model boundary. */
export function liquidHeating({ qKJ, mA, mB, cB }) {
  const waterCapacity = Math.max(1e-6, Number(mA) || 0.5) * CONST.c_water;
  const sampleCapacity = Math.max(1e-6, Number(mB) || 0.5) * Math.max(1, Number(cB) || 400);
  const capacityB = Number(cB);
  const sampleLimit = Math.abs(capacityB - 2440) < 1e-6 ? 78.4
    : Math.abs(capacityB - 1970) < 1e-6 ? 200 : 100;
  const limitKJ = Math.min(waterCapacity * 80, sampleCapacity * (sampleLimit - 20)) / 1000;
  const heatKJ = Math.min(qKJ, limitKJ);
  return { heatKJ, limitKJ, tA: 20 + heatKJ * 1000 / waterCapacity,
    tB: 20 + heatKJ * 1000 / sampleCapacity };
}

/** Enthalpy of water heated from −20 °C at one atmosphere. */
export function solveWaterPhase(massKg, qKJ) {
  const m = Math.max(0.05, massKg);
  const cIce = 2100;
  const Lf = 334000;
  const cWater = 4184;
  const Lv = 2260000;
  const cSteam = 2010;

  const Q1 = m * cIce * 20;      // -20 -> 0
  const Q2 = m * Lf;             // melting at 0
  const Q3 = m * cWater * 100;   // 0 -> 100
  const Q4 = m * Lv;             // boiling at 100

  const limitKJ = (Q1 + Q2 + Q3 + Q4 + 100 * m * cSteam) / 1000;
  const heatKJ = clamp(qKJ, 0, limitKJ);
  const Q = heatKJ * 1000;

  let T = -20;
  let phase = 'Katı (Buz)';
  let fIce = 0;
  let fWater = 0;
  let fSteam = 0;

  if (Q <= Q1) {
    T = -20 + Q / (m * cIce);
    phase = 'Katı (Buz)';
    fIce = 1;
  } else if (Q <= Q1 + Q2) {
    T = 0;
    const u = (Q - Q1) / Q2;
    phase = 'Erime Platosu (Buz + Su)';
    fIce = 1 - u;
    fWater = u;
  } else if (Q <= Q1 + Q2 + Q3) {
    T = (Q - Q1 - Q2) / (m * cWater);
    phase = 'Sıvı (Su)';
    fIce = 0;
    fWater = 1;
  } else if (Q <= Q1 + Q2 + Q3 + Q4) {
    T = 100;
    const u = (Q - Q1 - Q2 - Q3) / Q4;
    phase = 'Kaynama Platosu (Su + Buhar)';
    fIce = 0;
    fWater = 1 - u;
    fSteam = u;
  } else {
    T = 100 + (Q - Q1 - Q2 - Q3 - Q4) / (m * cSteam);
    phase = 'Gaz (Su Buharı)';
    fIce = 0;
    fWater = 0;
    fSteam = 1;
  }
  return { T, phase, heatKJ, limitKJ, fIce, fWater, fSteam, Q1: Q1 / 1000, Q2: Q2 / 1000, Q3: Q3 / 1000, Q4: Q4 / 1000 };
}

/** Two isothermal bodies exchanging heat through a fixed thermal conductance. */
export function calorimeter(state) {
  const C1 = Math.max(1e-6, Number(state.m1) || 0.5) * Math.max(1, Number(state.c1) || 400);
  const C2 = Math.max(1e-6, Number(state.m2) || 0.5) * CONST.c_water;
  const conductance = 950;
  const tau = C1 * C2 / ((C1 + C2) * conductance);
  const Td = (C1 * state.t1 + C2 * state.t2) / (C1 + C2);
  // Stop when the residual temperature difference is below 0.001 °C.
  const tMax = Math.ceil(tau * Math.log(Math.max(1, Math.abs(state.t1 - state.t2) / 0.001)));
  const t = Math.min(tMax, state.t || 0);
  const temperature = (initial, time) => time >= tMax ? Td : Td + (initial - Td) * Math.exp(-time / tau);
  const curT1 = temperature(state.t1, t);
  const curT2 = temperature(state.t2, t);
  return { C1, C2, Td, t, tMax, temperature, curT1, curT2, qTransfer: C1 * (state.t1 - curT1) };
}


/** Idealized LED with a calibrated Shockley junction and 100 Ω series resistor. */
export function ledCircuit(voltage, gap) {
  const safeGap = Math.max(0.1, Number(gap) || 1.8);
  const safeV = Number(voltage) || 0;
  const slope = 2 * 8.617333262e-5 * 300;
  const reference = safeGap * 0.82;
  const refArg = reference / slope;
  const saturation = refArg <= 700 ? 0.001 / Math.expm1(refArg) : 0;
  let lo = 0;
  let hi = Math.max(0, safeV) / 100;
  for (let i = 0; i < 27; i++) {
    const current = (lo + hi) / 2;
    const junction = safeV - 100 * current;
    const jArg = junction / slope;
    let diodeCurrent;
    if (refArg <= 700 && jArg <= 700) {
      diodeCurrent = saturation * Math.expm1(jArg);
    } else {
      const diffArg = (junction - reference) / slope;
      diodeCurrent = diffArg > 700 ? Infinity : 0.001 * Math.exp(Math.max(-700, diffArg));
    }
    if (diodeCurrent > current) lo = current;
    else hi = current;
  }
  const amps = (lo + hi) / 2;
  const junctionVoltage = safeV - 100 * amps;
  const depletionRatio = Math.min(2.0, Math.sqrt(Math.max(0.0625, 1 - junctionVoltage / (safeGap * 0.85))));
  const currentMA = amps * 1000;
  return { currentMA, junctionVoltage, depletionRatio, lit: currentMA > 0.3 };
}


/** Ideal power transmission with ohmic line losses, in MW, kV and amperes. */
export function transmissionLine(power, voltage, resistance) {
  if (!Number.isFinite(voltage) || Math.abs(voltage) < 1e-6) {
    return { current: 0, loss: 0, delivered: 0, efficiency: 0, overloaded: false };
  }
  const current = power * 1000 / voltage;
  const rawLoss = current ** 2 * resistance / 1e6;
  const loss = Math.min(power, rawLoss);
  const delivered = power - loss;
  return { current, loss, delivered, efficiency: power > 0 ? delivered / power : 0, overloaded: rawLoss >= power };
}

/** Ray from the upper mirror of a cutaway periscope to the fixed 45° mirror. */
export function periscopeRay(alpha, height, offset = 0) {
  const yTop = height / 2;
  const yBot = -yTop;
  const rawTan = Math.tan(alpha);
  const tanAlpha = Math.abs(rawTan) < 1e-6 ? (rawTan >= 0 ? 1e-6 : -1e-6) : rawTan;
  const first = [-offset / tanAlpha, yTop + offset];
  const down = [Math.cos(2 * alpha), -Math.sin(2 * alpha)];
  const rawDenom = down[0] + down[1];
  const denom = Math.abs(rawDenom) < 1e-6 ? (rawDenom >= 0 ? 1e-6 : -1e-6) : rawDenom;
  const t = -(first[0] + first[1] - yBot) / denom;
  const second = [first[0] + t * down[0], first[1] + t * down[1]];
  const hitsLower = t > 0 && Math.hypot(second[0], second[1] - yBot) <= 0.86 && Math.abs(second[0]) <= 0.76;
  const exit = [-down[1], -down[0]];
  return { first, down, second, exit, hitsLower };
}

/** Spherical sagitta measured from the vertex, with focus in scene coordinates. */
export function sphericalMirrorSurface(focus, height) {
  const radius = 2 * Math.abs(focus);
  const hSafe = Math.min(Math.abs(height), radius);
  return Math.sign(focus) * (radius - Math.sqrt(Math.max(0, radius * radius - hSafe * hSafe)));
}

/** Principal rays use the paraxial focal construction shown in the lesson. */
export function sphericalMirrorRays(focus) {
  return [[1.25, 'parallel'], [-1.03, 'focus'], [0.62, 'center'], [0, 'vertex']].map(([y, id]) => {
    const x = sphericalMirrorSurface(focus, y);
    const fromX = -4.5;
    const toX = -4.8;
    const dxFocus = x - focus;
    const dxCenter = x - 2 * focus;
    const focusSlope = y / (Math.abs(dxFocus) < 1e-6 ? (dxFocus >= 0 ? 1e-6 : -1e-6) : dxFocus);
    const centerSlope = y / (Math.abs(dxCenter) < 1e-6 ? (dxCenter >= 0 ? 1e-6 : -1e-6) : dxCenter);
    const inputSlope = { parallel: 0, focus: focusSlope, center: centerSlope, vertex: -0.31 }[id];
    const outputSlope = { parallel: focusSlope, focus: 0, center: centerSlope, vertex: 0.31 }[id];
    const start = [fromX, y + (fromX - x) * inputSlope];
    const hit = [x, y];
    const end = [toX, y + (toX - x) * outputSlope];
    const extension = focus < 0 || id === 'vertex' ? null : [id === 'center' ? 2 * focus : focus, 0];
    return { id, start, hit, end, extension };
  });
}

const SLAB_MEDIA = {
  water: { name: 'Saf Su', n: 1.33, brix: '0 °Bx', fill: 'rgba(56,189,248,0.28)', edge: '#0284c7' },
  sugar20: { name: 'Şeker Çözeltisi (%20)', n: 1.36, brix: '20 °Bx', fill: 'rgba(34,211,238,0.32)', edge: '#0891b2' },
  sugar50: { name: 'Şeker Çözeltisi (%50)', n: 1.42, brix: '50 °Bx', fill: 'rgba(16,185,129,0.28)', edge: '#059669' },
  glass: { name: 'Crown Cam', n: 1.52, brix: 'Katı', fill: 'rgba(99,102,241,0.26)', edge: '#4f46e5' },
  flint: { name: 'Flint Cam', n: 1.65, brix: 'Katı', fill: 'rgba(139,92,246,0.28)', edge: '#7c3aed' },
  diamond: { name: 'Elmas', n: 2.42, brix: 'Kristal', fill: 'rgba(244,114,182,0.24)', edge: '#db2777' }
};

export function solveParallelSlab(medKey, incDeg, thickCm) {
  const med = SLAB_MEDIA[medKey] || SLAB_MEDIA.glass;
  const iRad = deg2rad(incDeg);
  const sinR = clamp(Math.sin(iRad) / med.n, -1, 1);
  const rRad = Math.asin(sinR);
  const rDeg = rad2deg(rRad);
  const cosR = Math.max(0.05, Math.cos(rRad));
  const dCm = thickCm * (Math.sin(iRad - rRad) / cosR);
  const pathCm = thickCm / cosR;
  const speed10e8 = 3.0 / med.n;
  return { med, iRad, rRad, rDeg, dCm, pathCm, speed10e8 };
}

/** Near-normal apparent depth and the rays used to mark its virtual position. */
export function apparentDepthState(depth, observerIndex, mediumIndex) {
  const safeMedium = Math.max(1e-4, mediumIndex);
  const apparent = depth * observerIndex / safeMedium;
  const surfaceOffset = Math.min(0.35, depth * 0.14 * Math.min(1, observerIndex / safeMedium));
  return { apparent, surfaceOffset, emergentSlope: apparent > 1e-6 ? surfaceOffset / apparent : 0 };
}

export function calcEyeOptics(eyeType, objDist, diopter) {
  const dObj = Math.max(0.25, objDist);
  const invObj = 1 / dObj;
  const nEye = 1.336;   // Göz içi camsı cisim kırıcılık indisi
  const pRetina = 60.0; // Normal gözde retina odak gücü (Diyoptri)
  let pTotal;
  let idealDiopter = 0;
  if (eyeType === 'myopia') {
    // Miyop gözde optik güç fazladır; uzak noktanın (33 cm) içindeki yakın cisimlere uyumla net odaklanır
    const excess = Math.max(0, 3.0 - invObj);
    pTotal = pRetina + excess + diopter;
    idealDiopter = -excess;
  } else if (eyeType === 'hyperopia') {
    // Hipermetrop gözde sınırlı uyum (2.0 D) sonrası kırma gücü yetersiz kalır; odak retinanın arkasına düşer
    const deficit = Math.max(0, 2.5 + invObj - 2.0);
    pTotal = pRetina - deficit + diopter;
    idealDiopter = deficit;
  } else {
    // Normal göz uyum yeteneği ile gözlüksüz her mesafeyi retinaya odaklar
    pTotal = pRetina + diopter;
  }
  const sRetMm = (1000 * nEye) / pRetina; // ≈ 22.27 mm (göz içi eksenel odak uzunluğu)
  const sImgMm = (1000 * nEye) / Math.max(30, pTotal);
  const offsetMm = sImgMm - sRetMm; // < 0: retina önü, > 0: retina arkası
  return { pTotal, sRetMm, sImgMm, offsetMm, idealDiopter };
}

export function solveCompoundOptic(inst, f1Raw, f2Cm, tubeCm) {
  const isScope = inst === 'telescope';
  // Teleskopta f_obj = 20–80 cm, mikroskopta f_obj = 1,0–4,0 cm (gerçekçi odak ölçekleri)
  const fObjCm = isScope ? f1Raw : f1Raw / 20;
  const magObj = isScope ? 1 : tubeCm / fObjCm;
  const magEye = isScope ? 1 : 25 / f2Cm;
  const magAbs = isScope ? fObjCm / f2Cm : magObj * magEye;
  const totalLenCm = isScope ? fObjCm + f2Cm : fObjCm + tubeCm + f2Cm;
  const objDistCm = isScope ? Infinity : (fObjCm * (fObjCm + tubeCm)) / tubeCm;
  return { isScope, fObjCm, magObj, magEye, magAbs, totalLenCm, objDistCm };
}

export const PLANETS = {
  moon: { name: 'Ay', g: 1.62, sky: '#090d16', ground: '#64748b', accent: '#cbd5e1' },
  mars: { name: 'Mars', g: 3.72, sky: '#2c1410', ground: '#b45309', accent: '#fb923c' },
  earth: { name: 'Dünya', g: 10.0, sky: '#0c4a6e', ground: '#15803d', accent: '#38bdf8' },
  jupiter: { name: 'Jüpiter', g: 24.79, sky: '#2e1d12', ground: '#92400e', accent: '#fbbf24' }
};

export function solveDropFrame(planetKey, h, vCart) {
  const p = PLANETS[planetKey] || PLANETS.earth;
  const tFall = Math.sqrt((2 * h) / p.g);
  const vyHit = p.g * tFall;
  const vHit = Math.hypot(vCart, vyHit);
  const range = vCart * tFall;
  return { p, tFall, vyHit, vHit, range };
}

const MAG_MATERIALS = {
  dia: {
    name: 'Bizmut (Diyamanyetik)',
    short: 'Diyamanyetik',
    curieC: null,
    chiText: 'χ ≈ −1,66 × 10⁻⁴',
    tint: '#bae6fd',
    darkTint: '#0c4a6e',
    accent: '#06b6d4',
    deflect: -0.26
  },
  para: {
    name: 'Alüminyum (Paramanyetik)',
    short: 'Paramanyetik',
    curieC: null,
    chiText: 'χ ≈ +2,2 × 10⁻⁵',
    tint: '#fde68a',
    darkTint: '#78350f',
    accent: '#f59e0b',
    deflect: 0.24
  },
  ferro: {
    name: 'Demir (Ferromanyetik)',
    short: 'Ferromanyetik',
    curieC: 770,
    chiText: 'χ ≫ 1 (T_C = 770 °C)',
    tint: '#cbd5e1',
    darkTint: '#334155',
    accent: '#10b981',
    deflect: 0.78
  },
  nickel: {
    name: 'Nikel (Ferromanyetik)',
    short: 'Ferromanyetik',
    curieC: 358,
    chiText: 'χ ≫ 1 (T_C = 358 °C)',
    tint: '#ddd6fe',
    darkTint: '#4c1d95',
    accent: '#8b5cf6',
    deflect: 0.68
  }
};

export function solveMagMaterial(matKey, bExtMt, tempC) {
  const mat = MAG_MATERIALS[matKey] || MAG_MATERIALS.ferro;
  const tempK = tempC + 273.15;
  const bFrac = clamp(bExtMt / 100, 0, 1);
  let mRel = 0;
  let muR = 1;
  let phaseLabel = mat.short;
  let deflect = mat.deflect * bFrac;
  let order = 0;

  if (matKey === 'dia') {
    mRel = -0.22 * bFrac;
    muR = 0.99983;
    deflect = -0.28 * (0.25 + 0.75 * bFrac);
    order = -0.45 * bFrac;
  } else if (matKey === 'para') {
    const curieFactor = 298.15 / tempK;
    mRel = 0.36 * bFrac * curieFactor;
    muR = 1 + 0.000022 * curieFactor;
    deflect = 0.25 * bFrac * curieFactor;
    order = 0.42 * bFrac * curieFactor;
  } else {
    const tcK = mat.curieC + 273.15;
    if (tempC < mat.curieC) {
      const sNow = Math.sqrt(Math.max(0, 1 - tempK / tcK));
      const sRef = Math.sqrt(1 - 298.15 / tcK);
      const sNorm = clamp(sNow / sRef, 0, 1);
      const sat = Math.tanh(bExtMt / 18);
      mRel = sNorm * sat;
      const peakChi = matKey === 'ferro' ? 1200 : 480;
      muR = 1 + (peakChi * sNorm) / (1 + bExtMt / 24);
      deflect = mat.deflect * sNorm * (0.35 + 0.65 * sat);
      order = sNorm * (0.18 + 0.82 * sat);
      phaseLabel = 'Ferromanyetik (T < T_C)';
    } else {
      const cw = 65 / (tempC - mat.curieC + 65);
      mRel = 0.16 * bFrac * cw;
      muR = 1 + 0.003 * cw;
      deflect = 0.16 * bFrac * cw;
      order = 0.22 * bFrac * cw;
      phaseLabel = 'Paramanyetik Faz (T ≥ T_C)';
    }
  }
  const jitter = clamp((tempC - 20) / 880, 0.04, 1);
  return { mat, mRel, muR, phaseLabel, deflect, order, jitter };
}

const COIL_RADIUS_M = 0.11;
export function solveMetalDetector(scanCm, depthCm, freqKHz, condIdx) {
  const rM = Math.hypot(scanCm / 100, depthCm / 100);
  // Regularized quasi-static dipole-dipole coupling: (a² / (r² + a²))³ -> r⁻⁶ far-field decay (tx r⁻³ × rx r⁻³)
  const ratio = rM / COIL_RADIUS_M;
  const coupling = 1 / Math.pow(1 + ratio * ratio, 3);
  const signalMv = clamp(280 * (condIdx / 10) * (freqKHz / 12) * coupling, 0, 260);
  // Inductive RL eddy-current phase shift φ = atan(ωL / R)
  const phaseDeg = rad2deg(Math.atan(0.22 * freqKHz * condIdx));
  const targetName = condIdx < 2.5
    ? 'Mineral / Demir Oksit'
    : condIdx < 5.5
      ? 'Demir / Çelik'
      : condIdx < 8.0
        ? 'Alüminyum / Pirinç'
        : 'Bakır / Gümüş Cevheri';
  return { rCm: rM * 100, coupling, signalMv, phaseDeg, targetName };
}

export const ROAD_SURFACES = {
  dry: { name: 'Kuru Asfalt', decel: 7.5, roadColor: '#2c323b', sheen: 0.0, tag: 'Yüksek Tutuş' },
  wet: { name: 'Islak Asfalt', decel: 4.2, roadColor: '#273647', sheen: 0.25, tag: 'Orta Tutuş' },
  ice: { name: 'Buzlu Yol', decel: 1.6, roadColor: '#5c85a6', sheen: 0.48, tag: 'Düşük Tutuş' }
};

export function observationTime(st) {
  return clamp(st.t > 0 && Number.isFinite(st.simT) ? st.simT : st.timeS ?? 5, 0, 10);
}

export function solveMultiMotion(xA0, vA, vB0, aB, timeS) {
  const xA = xA0 + vA * timeS;
  const xB = vB0 * timeS + 0.5 * aB * timeS * timeS;
  const vB = vB0 + aB * timeS;
  const gap = xB - xA;
  const alwaysTogether = Math.abs(xA0) < 1e-6 && Math.abs(vB0 - vA) < 1e-6 && aB <= 1e-6;
  const startsSideBySideBAhead = Math.abs(xA0) < 1e-6 && (vB0 > vA + 1e-6 || (Math.abs(vB0 - vA) <= 1e-6 && aB > 1e-6));
  let meetT = null;
  if (alwaysTogether || startsSideBySideBAhead) {
    meetT = 0;
  } else if (aB > 1e-6) {
    const b = vB0 - vA;
    const c = -xA0;
    const disc = b * b - 4 * (0.5 * aB) * c;
    if (disc >= 0) {
      const t1 = (-b + Math.sqrt(disc)) / aB;
      if (t1 >= 0) meetT = t1;
    }
  } else if (vB0 > vA + 1e-6) {
    meetT = xA0 / (vB0 - vA);
  }
  return { xA, xB, vB, gap, meetT, alwaysTogether, startsSideBySideBAhead };
}

export function solveHeatPump(roomT, setT, outT, qNeed) {
  const tH = setT + 273.15;
  const tC = outT + 273.15;
  const dT = Math.max(tH - tC, 3);
  const copCarnot = tH / dT;
  const copReal = clamp(0.45 * copCarnot, 1.2, 7.5);
  const powerEl = qNeed / copReal;
  const qOutdoor = qNeed - powerEl;
  const savingPct = (1 - 1 / copReal) * 100;
  const heatingOn = roomT < setT;
  const deflectionMm = (roomT - setT) * 1.15;
  return { tH, tC, dT, copCarnot, copReal, powerEl, qOutdoor, savingPct, heatingOn, deflectionMm };
}

export function heatPumpState(st) {
  const live = st.t > 0 && Number.isFinite(st.roomTDyn);
  const roomT = live ? st.roomTDyn : clamp(st.roomT ?? 18, 12, 30);
  const setT = clamp(st.setT ?? 22, 18, 26);
  const outT = clamp(st.outT ?? 5, -15, 14);
  const qNeed = clamp(st.qNeed ?? 4, 1, 8);
  const r = solveHeatPump(roomT, setT, outT, qNeed);
  if (live && typeof st.heaterOn === 'boolean') r.heatingOn = st.heaterOn;
  return { roomT, setT, outT, qNeed, r };
}

export function electromagnetForceN(ni) {
  // Ferromanyetik çekirdek doyumu (F_sat = 36 kN, N·I_sat = 1550 A·sarım)
  const x = Math.max(0, Number(ni) || 0) / 1550;
  return 36000 * Math.pow(Math.tanh(x), 2);
}

export function electromagnetState(st) {
  const active = Number(st.powered) === 1;
  const isCrane = st.device !== 'relay';
  const I = active ? Number(st.coilCurrent ?? 3) : 0;
  const N = Number(st.turns ?? 300);
  const visibleTurns = 4 + Math.round(N / 50);
  const ni = I * N;
  const fMagN = active ? electromagnetForceN(ni) : 0;
  const saturated = active && ni >= 2200;
  const loadKg = Number(st.loadKg ?? 600);
  const loadG = loadKg * CONST.g;
  const threshN = isCrane ? loadG : 4200;
  const ok = active && fMagN >= threshN;
  const result = isCrane
    ? (!active ? 'Yük bırakıldı' : ok ? (saturated ? 'Yük tutuluyor (Doyum)' : 'Yük tutuluyor') : 'Aşırı yük')
    : (!active ? 'Kontak açık' : ok ? 'Kontak kapalı' : 'Çekim yetersiz');
  return { active, isCrane, I, N, visibleTurns, ni, fMagN, saturated, loadKg, loadG, threshN, ok, result };
}

export function brakingDistance(speed, deceleration) {
  return speed ** 2 / (2 * deceleration);
}
export function wavelength(speed, frequency) {
  return speed / frequency;
}

// Saved ripple-tank sessions may supply wavelength directly.
export function rippleWavelength(state) {
  return 'lambda' in state && Number.isFinite(state.lambda) && state.lambda > 0
    ? state.lambda : wavelength(state.v ?? 2.2, Math.max(1e-4, state.freq ?? 2.2));
}

// Resolve immersion in the canonical vessel coordinates before drawing either
// view. Only simulation steps and pointer actions commit the accumulated spill.
export function overflowBalance(st) {
  const G = CONST.g;
  const V = st.volL * 1e-3;
  const gObj = st.rhoObj * V * G;
  const tethered = st.mode === 'tethered';
  const freeFrac = clamp(st.rhoObj / Math.max(1, st.rhoFluid), 0, 1);
  const submergedFrac = tethered ? 1.0 : freeFrac;
  const gOutEq = st.rhoFluid * V * submergedFrac * G;
  const dG1Eq = gObj - gOutEq;
  const prog = clamp(st.dropProg ?? 0, 0, 1);
  const carryEnd = 0.28;
  const side = 0.88 + Math.cbrt(st.volL) * 0.42;
  const vCx = -2.2;
  const vW = 4.2;
  const vBot = -2.1;
  const vSpoutY = 1.15;
  const vTop = 2.05;
  const tetherTaut = tethered && st.rhoObj < st.rhoFluid;
  const isSunk = st.rhoObj > st.rhoFluid;
  const floatObjY = vSpoutY + side * (0.5 - freeFrac);
  const targetObjY = tetherTaut
    ? vBot + side * 0.5 + 0.72
    : st.rhoObj < st.rhoFluid
      ? floatObjY
      : Math.abs(st.rhoObj - st.rhoFluid) < 1
        ? (vBot + vSpoutY) * 0.5
        : vBot + side * 0.5 + 0.04;
  const mouthY = vSpoutY + side * 0.5 + 0.08;

  const onBench = !st._dragging && prog <= 1e-4;
  let inTank = false;
  let objY = mouthY;
  let tetherEngaged = false;
  if (st._dragging) {
    const dx = Number.isFinite(st._dragX) ? st._dragX : 5.9;
    objY = Number.isFinite(st._dragY) ? st._dragY : mouthY;
    inTank = dx >= vCx - vW * 0.42 && dx <= vCx + vW * 0.42 && objY - side * 0.5 < vTop;
  } else if (prog >= carryEnd) {
    inTank = true;
    const subP = (prog - carryEnd) / (1 - carryEnd);
    if (tetherTaut) {
      if (subP < 0.42) {
        const fP = 1 - Math.pow(1 - subP / 0.42, 2.2);
        objY = mouthY + (floatObjY - mouthY) * fP;
      } else {
        tetherEngaged = true;
        // Compute the remaining fraction directly: at full travel the
        // previous subtraction rounded below zero before a fractional power.
        const tP = 1 - Math.pow(clamp((1 - subP) / 0.58, 0, 1), 2.2);
        objY = floatObjY + (targetObjY - floatObjY) * tP;
      }
    } else {
      const smoothP = 1 - Math.pow(1 - subP, 2.4);
      objY = mouthY + (targetObjY - mouthY) * smoothP;
    }
  }
  const settled = !st._dragging && prog >= 0.999;
  const curSubFrac = !inTank
    ? 0
    : settled
      ? submergedFrac
      : clamp((vSpoutY - (objY - side * 0.5)) / side, 0, 1);
  const overflowFrac = Math.max(clamp(st.maxSubFrac || 0, 0, 1), curSubFrac);
  const curGOut = st.rhoFluid * V * overflowFrac * G;
  const curFBuoy = st.rhoFluid * V * curSubFrac * G;
  const floorGap = (objY - side * 0.5) - (vBot + 0.04);
  const contactFrac = !inTank || st._dragging ? 0 : (prog >= 0.995 ? 1 : clamp(1 - floorGap / 0.14, 0, 1));
  const curDG1Raw = !inTank
    ? -curGOut
    : st._dragging
      ? (curFBuoy - curGOut)
      : tetherTaut
        ? (tetherEngaged ? Math.min(0, gObj - curGOut) : 0)
        : (isSunk ? (gObj - curGOut) * contactFrac : 0);
  const curDG1 = Math.abs(curDG1Raw) < 0.005 ? 0 : curDG1Raw;

  return {
    V, gObj, tethered, submergedFrac, dG1Eq, prog, carryEnd, side, vCx, vW, vBot, vSpoutY, vTop,
    tetherTaut, isSunk, floatObjY, targetObjY, mouthY, onBench, inTank, objY, tetherEngaged,
    settled, curSubFrac, overflowFrac, curGOut, curFBuoy, contactFrac, curDG1
  };
}

// The canvas uses positive y down, Three.js uses positive y up.
export function waveProfile(u, time, resource) {
  return (Math.sin(10*u - time*(2.2 + resource*0.16)) +
    0.25*Math.cos(18*u - time*3.1)) * (5 + resource*1.15);
}
