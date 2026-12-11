/**
 * TYMM Fizik Laboratuvarı v2 — Exact Scientific Math & Physics Solver Core
 * Pure ES Module, zero dependencies, SI units throughout.
 */

export const CONST = Object.freeze({
  g: 9.81,         // m/s² (standard gravity)
  g10: 10.0,       // m/s² (MEB simplified when requested)
  G: 6.6743e-11,   // N·m²/kg²
  c: 2.99792458e8, // m/s
  c_sound_air: 343, // m/s in air near 20 °C
  k_e: 8.98755179e9, // N·m²/C²
  eps0: 8.8541878e-12,
  mu0: 4 * Math.PI * 1e-7,
  e: 1.602176634e-19, // C
  h: 6.62607015e-34,  // J·s
  h_eV: 4.135667696e-15, // eV·s
  hc_eVnm: 1239.84198,   // eV·nm
  m_e: 9.1093837e-31,    // kg
  m_p: 1.6726219e-27,    // kg
  k_B: 1.380649e-23,     // J/K
  R_gas: 8.3144626,      // J/(mol·K)
  P_atm: 101325,         // Pa
  rho_water: 1000,       // kg/m³
  rho_hg: 13600,         // kg/m³
  c_water: 4184          // J/(kg·K)
});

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

export function gravityWavePhaseSpeed(frequency, depth) {
  if (!(frequency > 0) || !(depth > 0)) return 0;
  const omega = 2 * Math.PI * frequency;
  const target = omega ** 2 / CONST.g;
  let low = 0;
  let high = target + Math.sqrt(target / depth);
  // Solve k tanh(kh) = ω²/g. The left side increases monotonically for k > 0.
  for (let guard = 0; guard < 64 && high * Math.tanh(high * depth) < target; guard++) high *= 2;
  for (let i = 0; i < 36; i++) {
    const mid = (low + high) / 2;
    if (mid * Math.tanh(mid * depth) < target) low = mid;
    else high = mid;
  }
  return omega / ((low + high) / 2);
}

// Required force balance for circular motion in the bank's cross-section, per unit mass.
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

export function barometerColumn({ altitude, fluidRho, tiltDeg }) {
  const safeRho = Math.max(1, Number(fluidRho) || 1000);
  const safeTilt = clamp(tiltDeg ?? 0, -88.9, 88.9);
  const pressure = CONST.P_atm * Math.exp(-altitude / 8400);
  const height = pressure / (safeRho * CONST.g);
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

export function stringPulse({ F, mu1, scenario, simT }) {
  const safeF = Math.max(1e-6, Number(F) || 1);
  const safeMu = Math.max(1e-6, Number(mu1) || 0.01);
  const isJunction = scenario === 'thin2thick' || scenario === 'thick2thin';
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
  const pulse = (dx, sigma) => 2 * Math.exp(-0.5 * (dx / sigma) ** 2);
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
  const tMax = Math.ceil(6 * tau);
  const t = Math.min(tMax, state.t || 0);
  const temperature = (initial, time) => Td + (initial - Td) * Math.exp(-time / tau);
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
