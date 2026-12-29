import * as studioArt from '../studio_illustration.js';
import { ATOM_STRUCTURE_SIM } from './atomic_structure.js';
/**
 * 12. Sınıf TYMM Fizik — Atom Fiziğine Giriş ve Modern Fizik
 * FİZ.12.4.1 (2B), FİZ.12.4.2 (2B), FİZ.12.4.3 (2B), FİZ.12.4.7 (3B)
 */
import { CONST, clamp, fmt, wavelengthToColor } from '../../core/math.js';
import { addContactAO, addDialGauge, addInstrumentDisplay, pbrMat } from '../../core/rigs3d_helpers.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';

const METALS = {
  Cs: { name: 'Sezyum (Cs)', W0: 2.14, color: '#eab308' },
  Na: { name: 'Sodyum (Na)', W0: 2.28, color: '#f97316' },
  Zn: { name: 'Çinko (Zn)', W0: 4.30, color: '#64748b' },
  Pt: { name: 'Platin (Pt)', W0: 5.65, color: '#cbd5e1' }
};

function photonColorForNm(nm) {
  if (nm < 380) return '#a855f7'; // UV violet
  if (nm > 750) return '#991b1b'; // IR deep red
  return wavelengthToColor(nm);
}

function kelvinToBlackbodyRGB(kelvin) {
  const t = clamp(kelvin, 1200, 12000) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = clamp(99.4708025861 * Math.log(t) - 161.1195681661, 0, 255);
    b = t <= 19 ? 0 : clamp(138.5177312231 * Math.log(t - 10) - 305.0447927307, 0, 255);
  } else {
    r = clamp(329.698727446 * Math.pow(t - 60, -0.1332047592), 0, 255);
    g = clamp(288.1221695283 * Math.pow(t - 60, -0.0755148492), 0, 255);
    b = 255;
  }
  return [Math.round(r), Math.round(g), Math.round(b)];
}

const WIEN_NM_K = 2.897771955e6;
const PLANCK_PEAK_X = 4.9651142317;
const PLANCK_PEAK_DENOM = Math.expm1(PLANCK_PEAK_X);
const SPECTRUM_MIN = 150;
const SPECTRUM_MAX = 2500;

function planckNormalized(wavelengthNm, temperature) {
  const ratio = WIEN_NM_K / (temperature * wavelengthNm);
  return ratio ** 5 * PLANCK_PEAK_DENOM / Math.expm1(PLANCK_PEAK_X * ratio);
}

function rayleighJeansNormalized(wavelengthNm, temperature) {
  const ratio = WIEN_NM_K / (temperature * wavelengthNm);
  return ratio ** 4 * PLANCK_PEAK_DENOM / PLANCK_PEAK_X;
}

const CATHODE_X = -2.42;
const ANODE_X = 2.4;
const ELECTRON_SPEED_SCALE = 2.4;

function photoelectricReading(state) {
  const metal = METALS[state.metal] || METALS.Na;
  const ePhoton = CONST.hc_eVnm / state.lambda;
  const ekMax = Math.max(0, ePhoton - metal.W0);
  let collectedFraction = 0;
  if (ekMax > 0 && state.voltage > -ekMax) {
    // Deneysel fotoelektrik I–V eğrisi: V = −V_k'de 0, V = 0'da %65, V > 0'da doyuma yükselir
    const zeroFrac = 0.65;
    collectedFraction = state.voltage <= 0
      ? zeroFrac * clamp(1 + state.voltage / ekMax, 0, 1)
      : clamp(zeroFrac + (1 - zeroFrac) * (1 - Math.exp(-state.voltage / 1.0)), 0, 1);
  }
  const currentMA = 12 * state.intensity / 100 * collectedFraction;
  return { metal, ePhoton, ekMax, currentMA };
}

export const GRADE12_MODERN = [
  // =========================================================================
  // FİZ.12.4.1 — Planck Sabitinin Modern Fiziğin Doğuşundaki Etkisi: Siyah Cisim Işıması
  // =========================================================================
  {
    code: 'FİZ.12.4.1',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: true,
    title: 'Siyah Cisim Işıması ve Planck',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Farklı sıcaklıklarda ölçülen ışıma tayfını iki kuramsal modelle karşılaştırır.',
    context: 'Farklı sıcaklıklardaki bir fırından yayılan ışığı incele. Tayf eğrileri arasında ne gibi farklar görüyorsun?',
    steps: [
      'Tahmin Et: Bir cismin sıcaklığı arttırıldığında yaydığı en güçlü ışığın dalga boyu kırmızıya mı, yoksa mavi/morötesine mi kayar?',
      'Gözle: Sıcaklığı 1800 K’den 8000 K’e çıkarıp Planck ve klasik eğrileri karşılaştır; inceleme düzeyinden fotoelektrik bağlantısını seçerek tepe foton enerjisini metal bağlanma enerjisiyle kıyasla.',
      'Açıkla: Klasik model ve Planck modeli hangi bölgelerde gözlemlerine daha yakın? İki sıcaklıktaki sonuçlarınla açıkla.'
    ],
    misconception: 'Siyah cismin siyah renkte olduğu veya yalnızca görünür ışık yaydığı sanılır; oysa ideal siyah cisim üzerine düşen tüm ışınımı soğurur ve sıcaklığına bağlı sürekli bir tayfta ışıma yapar.',
    enrichment: true,
    boundary: 'İdeal oyuk siyah cisim ışıyıcısı (yayıcılık 1) modellenmiştir; tayf şiddeti eğrileri seçilen sıcaklıktaki tepe değerine göre normalize edilmiştir. Wien/Stefan–Boltzmann akısı ve hedef metalle fotoelektrik bağlantı ek inceleme düzeylerindedir.',
    sources: [
      { label: 'OpenStax · Siyah cisim ışıması ve Planck hipotezi', url: 'https://openstax.org/books/university-physics-volume-3/pages/6-1-blackbody-radiation' }
    ],
    legend: [
      { color: PALETTE.emerald, label: 'Planck Modeli' },
      { color: PALETTE.red, label: 'Klasik Kuram' },
      { color: PALETTE.amber, label: 'Tepe Dalga Boyu' },
      { color: PALETTE.cyan, label: 'Eşik Dalga Boyu (λ₀)' }
    ],
    controls: [
      {
        id: 'lesson',
        label: 'İnceleme düzeyi',
        type: 'select',
        default: 'core',
        options: [
          { value: 'core', label: 'Sıcaklık ve tayf karşılaştırması' },
          { value: 'advanced', label: 'Wien ve Stefan–Boltzmann · zenginleştirme' },
          { value: 'photoelectric', label: 'Planck sabiti ve fotoelektrik bağlantısı' }
        ]
      },
      { id: 'T', label: 'Sıcaklık', min: 1500, max: 8000, step: 100, default: 3200, unit: 'K' },
      {
        id: 'modelModu',
        type: 'select',
        label: 'Tayf Modeli',
        default: 'karsilastir',
        options: [
          { value: 'karsilastir', label: 'Planck ve Klasik' },
          { value: 'planck', label: 'Yalnızca Planck' }
        ]
      },
      {
        id: 'targetMetal',
        type: 'select',
        label: 'Hedef Metal',
        default: 'Na',
        visibleWhen: (st) => st.lesson === 'photoelectric',
        options: [
          { value: 'Cs', label: 'Sezyum (W₀ = 2,14 eV)' },
          { value: 'Na', label: 'Sodyum (W₀ = 2,28 eV)' },
          { value: 'Zn', label: 'Çinko (W₀ = 4,30 eV)' },
          { value: 'Pt', label: 'Platin (W₀ = 5,65 eV)' }
        ]
      }
    ],
    presets: [
      { label: 'Kızıl Fırın', values: { T: 1800, modelModu: 'karsilastir' } },
      { label: 'Akkor Filaman', values: { T: 3000, modelModu: 'karsilastir' } },
      { label: 'Güneş Yüzeyi', values: { T: 5800, modelModu: 'karsilastir' } },
      { label: 'Mavi Yıldız', values: { T: 8000, modelModu: 'karsilastir' } },
      { label: 'Fotoelektrik Bağlantısı', values: { lesson: 'photoelectric', T: 5800, modelModu: 'karsilastir', targetMetal: 'Na' } }
    ],
    probe: {
      question: 'Bir siyah cisim oyuk fırınının sıcaklığı 2500 K’den 6000 K’ye çıkarıldığında ışıma tayfında ne gözlenir?',
      options: [
        'Klasik kuram morötesi bölgede sıfıra iner.',
        'Yalnızca tek bir dalga boyunda kesikli çizgi yayınlanır.',
        'Tepe dalga boyu kızılötesine kayar ve toplam ışıma azalır.',
        'Tepe dalga boyu kısalır ve toplam ışıma şiddeti artar.'
      ],
      correct: 3,
      explanation: 'Sıcaklık arttıkça siyah cismin yaydığı toplam enerji çok hızlı artar ve maksimum ışımanın dalga boyu kızılötesinden görünür/morötesi bölgeye doğru kısalır.'
    },
    init(state) {
      state.glowPhase = 0;
    },
    update(state, dt) {
      state.glowPhase = (state.glowPhase + dt * 2.4) % (Math.PI * 200);
    },
    render2D(lab, state) {
      const compact = lab.width < 650 && lab.height >= lab.width * 0.65;
      lab.setView(0, compact ? -0.34 : -0.05, compact ? 8.5 : 12.6, '', compact ? 10.65 : 7.4);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const [r, g, b] = kelvinToBlackbodyRGB(state.T);
      const bbColor = `rgb(${r}, ${g}, ${b})`;
      const bbGlow = `rgba(${r}, ${g}, ${b}, 0.55)`;
      const peakNm = WIEN_NM_K / state.T;

      // Grounded studio spectrometer bench
      lab.drawLabBench(compact ? 1.12 : -2.95, compact ? -3.6 : -5.8, compact ? 3.6 : 6.0, { thickness: 0.34, ticks: false });

      // Left Apparatus: Insulated Blackbody Cavity Furnace + Glowing Thermal Sphere
      const furX = compact ? 0 : -3.35;
      const furY = compact ? 2.52 : 0.55;
      const furP = lab.toScreen(furX, furY);
      const furW = 2.6 * lab.scale;
      const furH = 2.4 * lab.scale;

      ctx.save();
      const furL = furP.x - furW * 0.5;
      const furT = furP.y - furH * 0.5;
      const legW = Math.max(6, furW * 0.08);
      const legH = Math.max(8, furH * 0.14);
      // Grounded soft contact shadow under furnace isolation feet
      ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.beginPath();
      ctx.ellipse(furP.x, furT + furH + legH - 1, furW * 0.44, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Steel isolation feet beneath furnace housing
      for (const sgn of [-1, 1]) {
        const lx = furP.x + sgn * furW * 0.31 - legW * 0.5;
        const lg = ctx.createLinearGradient(lx, 0, lx + legW, 0);
        lg.addColorStop(0, '#334155');
        lg.addColorStop(0.4, '#cbd5e1');
        lg.addColorStop(1, '#0f172a');
        ctx.fillStyle = lg;
        ctx.fillRect(lx, furT + furH - 1, legW, legH);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(lx - 2, furT + furH + legH - 3, legW + 4, 3);
      }

      // Ceramic insulated outer furnace housing
      const furGrad = ctx.createLinearGradient(furL, furT, furL + furW, furT + furH);
      furGrad.addColorStop(0, '#526074');
      furGrad.addColorStop(0.45, '#1e293b');
      furGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = furGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(furL, furT, furW, furH, 12);
      ctx.fill();
      ctx.stroke();
      // Subtle recessed inner bezel bevel, top specular gleam & radial-shaded corner bolts
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(furL + 12, furT + 1.5);
      ctx.lineTo(furL + furW - 12, furT + 1.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(furL + 4, furT + 4, Math.max(4, furW - 8), Math.max(4, furH - 8), 9);
      ctx.stroke();
      for (const [bx, by] of [
        [furL + 10, furT + 10],
        [furL + furW - 10, furT + 10],
        [furL + 10, furT + furH - 10],
        [furL + furW - 10, furT + furH - 10]
      ]) {
        const boltG = ctx.createRadialGradient(bx - 0.8, by - 0.8, 0.4, bx, by, 2.8);
        boltG.addColorStop(0, '#f1f5f9');
        boltG.addColorStop(0.6, '#64748b');
        boltG.addColorStop(1, '#1e293b');
        ctx.fillStyle = boltG;
        ctx.beginPath();
        ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(bx - 1.5, by - 0.6);
        ctx.lineTo(bx + 1.5, by + 0.6);
        ctx.stroke();
      }

      // Cutaway refractory ceramic brick ring surrounding spherical Hohlraum cavity
      const cavR = Math.max(10, 0.72 * lab.scale);
      const brickOuterR = Math.min(furW, furH) * 0.45;
      const brickInnerR = Math.min(brickOuterR - 2, cavR * 1.05);
      ctx.save();
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, Math.max(2, brickOuterR), 0, Math.PI * 2);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Radial refractory brick mortar joints
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
      ctx.lineWidth = 1;
      for (let bi = 0; bi < 12; bi++) {
        const ang = (bi * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(furP.x + Math.cos(ang) * brickInnerR, furP.y + Math.sin(ang) * brickInnerR);
        ctx.lineTo(furP.x + Math.cos(ang) * brickOuterR, furP.y + Math.sin(ang) * brickOuterR);
        ctx.stroke();
      }
      // Glowing nichrome heating coils embedded around cavity liner
      const heatNorm = clamp((state.T - 1500) / 6500, 0, 1);
      const coilR = (brickInnerR + brickOuterR) * 0.5;
      for (let ci = 0; ci < 12; ci++) {
        const ang = ((ci + 0.5) * Math.PI * 2) / 12;
        if (!compact && Math.abs(Math.sin(ang)) < 0.22 && Math.cos(ang) > 0) continue; // aperture exit slot
        const cx = furP.x + Math.cos(ang) * coilR;
        const cy = furP.y + Math.sin(ang) * coilR;
        const glowRad = Math.max(2.5, (brickOuterR - brickInnerR) * 0.44);
        const cg = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, glowRad);
        cg.addColorStop(0, heatNorm > 0.55 ? '#fef9c3' : '#fdba74');
        cg.addColorStop(0.5, lab._withAlpha(bbColor, 0.72));
        cg.addColorStop(1, lab._withAlpha(bbColor, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Inner spherical blackbody cavity glowing with Planckian RGB color
      const pulse = 1 + 0.03 * Math.sin(state.glowPhase || 0);
      const haloR = Math.max(4, cavR * 1.38 * pulse);
      const outerHalo = ctx.createRadialGradient(furP.x, furP.y, Math.max(1, cavR * 0.55), furP.x, furP.y, haloR);
      outerHalo.addColorStop(0, lab._withAlpha(bbColor, lab.isDark ? 0.42 : 0.28));
      outerHalo.addColorStop(0.55, lab._withAlpha(bbColor, lab.isDark ? 0.14 : 0.08));
      outerHalo.addColorStop(1, lab._withAlpha(bbColor, 0));
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      const cavGrad = ctx.createRadialGradient(furP.x - cavR * 0.12, furP.y - cavR * 0.12, 2, furP.x, furP.y, cavR);
      cavGrad.addColorStop(0, '#ffffff');
      cavGrad.addColorStop(0.35, bbColor);
      cavGrad.addColorStop(0.88, '#18181b');
      cavGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = cavGrad;
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, cavR, 0, Math.PI * 2);
      ctx.fill();

      // Equilibrium thermal rays repeatedly reflecting inside the Hohlraum cavity
      ctx.save();
      ctx.beginPath();
      ctx.arc(furP.x, furP.y, Math.max(2, cavR - 1.5), 0, Math.PI * 2);
      ctx.clip();
      const bounceAngles = [0.06, 2.38, 4.48, 1.38, 3.68, 0.06];
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
      ctx.lineWidth = 0.95;
      ctx.setLineDash([4, 3]);
      ctx.lineDashOffset = -(state.glowPhase || 0) * 14;
      ctx.beginPath();
      bounceAngles.forEach((a, idx) => {
        const px = furP.x + Math.cos(a) * (cavR - 2);
        const py = furP.y + Math.sin(a) * (cavR - 2);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      // Right pinhole aperture brass flange & thermal beam toward spectrometer
      if (!compact) {
        const apP = lab.toScreen(furX + 1.32, furY);
        const beamEnd = lab.toScreen(-0.35, furY);
        // Dark exit channel through refractory liner
        ctx.fillStyle = '#09090b';
        ctx.fillRect(furP.x + cavR * 0.85, furP.y - 4.5, Math.max(4, apP.x - (furP.x + cavR * 0.85)), 9);
        const slitCore = ctx.createLinearGradient(furP.x + cavR * 0.85, furP.y, apP.x + 2, furP.y);
        slitCore.addColorStop(0, '#ffffff');
        slitCore.addColorStop(1, bbColor);
        ctx.fillStyle = slitCore;
        ctx.fillRect(furP.x + cavR * 0.85, furP.y - 2.3, Math.max(4, apP.x - (furP.x + cavR * 0.85) + 2), 4.6);
        // Stepped machined brass nozzle collar
        const brassG = ctx.createLinearGradient(0, apP.y - 10, 0, apP.y + 10);
        brassG.addColorStop(0, '#fcd34d');
        brassG.addColorStop(0.5, '#b45309');
        brassG.addColorStop(1, '#78350f');
        ctx.fillStyle = brassG;
        ctx.fillRect(apP.x - 5, apP.y - 10, 7, 6);
        ctx.fillRect(apP.x - 5, apP.y + 4, 7, 6);

        const beamGrad = ctx.createLinearGradient(apP.x, apP.y, beamEnd.x, beamEnd.y);
        beamGrad.addColorStop(0, lab._withAlpha(bbColor, lab.isDark ? 0.44 : 0.34));
        beamGrad.addColorStop(0.55, lab._withAlpha(bbColor, lab.isDark ? 0.16 : 0.12));
        beamGrad.addColorStop(1, lab._withAlpha(bbColor, 0));
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(apP.x, apP.y - 5.5);
        ctx.lineTo(beamEnd.x, beamEnd.y - 26);
        ctx.lineTo(beamEnd.x, beamEnd.y + 26);
        ctx.lineTo(apP.x, apP.y + 5.5);
        ctx.closePath();
        ctx.fill();
        // Subtle animated electromagnetic wave envelope along emitted beam axis
        const bSpan = Math.max(0, beamEnd.x - apP.x);
        if (bSpan > 16) {
          const kFreq = 0.16 + heatNorm * 0.24;
          ctx.globalAlpha = lab.isDark ? 0.62 : 0.56;
          ctx.strokeStyle = lab.isDark ? '#ffffff' : lab._shadeColor(bbColor, -28);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let wx = 0; wx <= bSpan * 0.88; wx += 2.5) {
            const env = Math.sin((wx / (bSpan * 0.88)) * Math.PI) * 5.2;
            const wy = apP.y + env * Math.sin(wx * kFreq - (state.glowPhase || 0) * 6);
            if (wx === 0) ctx.moveTo(apP.x + wx, wy);
            else ctx.lineTo(apP.x + wx, wy);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Embedded miniature pyrometer display strip on bottom furnace bezel
      if (furW >= 92 && furH >= 74) {
        const wienPeakNm = Math.round(2897770 / Math.max(300, state.T));
        const dispW = Math.min(furW - 22, 128);
        const dispH = 15;
        const dx = furP.x - dispW * 0.5;
        const dy = furT + furH - dispH - 4;
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(dx, dy, dispW, dispH, 3.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 8.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${state.T} K · ${wienPeakNm} nm`, furP.x, dy + dispH * 0.52);
      }
      ctx.restore();

      // Interactive temperature scrub handle directly on furnace
      lab.registerScrubHandle('bb_temp', furX, furY, (dx, _dy, start) => {
        state.T = clamp(Math.round((start + dx * 18) / 100) * 100, 1500, 8000);
        if (state.syncUI) state.syncUI();
      }, { radius: 26, color: bbColor, getValue: () => state.T, hint: '' });

      // Right Studio Panel: Live Planck Quantum vs Classical UV Catastrophe Curve
      const isPhoto = state.lesson === 'photoelectric';
      const targetMetalKey = METALS[state.targetMetal] ? state.targetMetal : 'Na';
      const targetMetal = METALS[targetMetalKey];
      const lambda0 = CONST.hc_eVnm / targetMetal.W0;
      const peakPhotonEV = CONST.hc_eVnm / peakNm;
      const ekPeak = Math.max(0, peakPhotonEV - targetMetal.W0);
      const pTL = lab.toScreen(compact ? -4.08 : -0.35, compact ? 0.50 : 2.75);
      const pBR = lab.toScreen(compact ? 4.08 : 5.85, compact ? (isPhoto ? -2.84 : -3.65) : -1.05);
      const pw = Math.max(10, pBR.x - pTL.x);
      const ph = Math.max(10, pBR.y - pTL.y);

      ctx.save();
      const darkPl = lab.isDark;
      ctx.fillStyle = darkPl ? 'rgba(9, 14, 28, 0.90)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = darkPl ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      const gx0 = pTL.x + Math.min(38, pw * 0.16);
      const gy0 = pBR.y - Math.min(28, ph * 0.24);
      const gw = Math.max(1, pBR.x - gx0 - Math.min(16, pw * 0.10));
      const gh = Math.max(1, gy0 - pTL.y - Math.min(24, ph * 0.28));

      // Subtle visible band highlight (380-750 nm) inside the 150-2500 nm plot
      const minNm = SPECTRUM_MIN;
      const maxNm = SPECTRUM_MAX;
      const xVisL = gx0 + ((380 - minNm) / (maxNm - minNm)) * gw;
      const xVisR = gx0 + ((750 - minNm) / (maxNm - minNm)) * gw;
      const visGrad = ctx.createLinearGradient(xVisL, 0, xVisR, 0);
      visGrad.addColorStop(0.0, 'rgba(124, 58, 237, 0.25)');
      visGrad.addColorStop(0.25, 'rgba(37, 99, 235, 0.25)');
      visGrad.addColorStop(0.5, 'rgba(34, 197, 94, 0.25)');
      visGrad.addColorStop(0.75, 'rgba(234, 179, 8, 0.25)');
      visGrad.addColorStop(1.0, 'rgba(220, 38, 38, 0.25)');
      ctx.fillStyle = visGrad;
      ctx.fillRect(xVisL, gy0 - gh, xVisR - xVisL, gh);

      // Photoelectric link mode: shade electron-ejecting band (λ < λ₀) and draw threshold line
      if (isPhoto) {
        const xThr = gx0 + clamp((lambda0 - minNm) / (maxNm - minNm), 0, 1) * gw;
        if (xThr > gx0 + 1) {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
          ctx.fillRect(gx0, gy0 - gh, xThr - gx0, gh);
        }
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(xThr, gy0 - gh);
        ctx.lineTo(xThr, gy0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = darkPl ? '#67e8f9' : '#0e7490';
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = xThr > gx0 + gw * 0.72 ? 'right' : 'left';
        drawRichCtxText(ctx, `λ₀=${Math.round(lambda0)} nm`, xThr + (xThr > gx0 + gw * 0.72 ? -5 : 5), gy0 - 6);
      }

      // Axes & labels
      ctx.strokeStyle = darkPl ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 - gh); ctx.lineTo(gx0, gy0); ctx.lineTo(gx0 + gw, gy0);
      ctx.stroke();

      ctx.fillStyle = darkPl ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.modelModu === 'karsilastir' ? 'Planck ve Rayleigh–Jeans' : 'Planck tayfı', pTL.x + pw * 0.5, pTL.y + 13, Math.max(1, pw - 8));
      ctx.fillStyle = darkPl ? '#cbd5e1' : '#334155';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('Dalga Boyu (nm)', gx0 + gw * 0.5, pBR.y - 8);
      const visLabelX = (xVisL + xVisR) * 0.5;
      const showVisLabel = gw > 200;
      if (showVisLabel) {
        ctx.fillStyle = darkPl ? '#f1f5f9' : '#1e293b';
        ctx.fillText('Görünür', visLabelX, gy0 - gh + 10);
      }

      const yMaxNorm = 1.35;
      // Classical Rayleigh-Jeans curve (diverging in UV)
      if (state.modelModu === 'karsilastir') {
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 120; i++) {
          const nm = minNm + ((maxNm - minNm) * i) / 120;
          const val = rayleighJeansNormalized(nm, state.T);
          if (val > yMaxNorm * 1.15) continue;
          const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
          const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Planck quantum curve
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      for (let i = 0; i <= 140; i++) {
        const nm = minNm + ((maxNm - minNm) / 140) * i;
        const val = planckNormalized(nm, state.T);
        const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
        const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(gx0 + gw, gy0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fill();

      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const nm = minNm + ((maxNm - minNm) / 140) * i;
        const val = planckNormalized(nm, state.T);
        const px = gx0 + ((nm - minNm) / (maxNm - minNm)) * gw;
        const py = gy0 - clamp(val / yMaxNorm, 0, 1) * gh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Vertical dashed Wien peak marker line + peak wavelength dot & λ_max badge
      const peakX = gx0 + clamp((peakNm - minNm) / (maxNm - minNm), 0, 1) * gw;
      const peakY = gy0 - planckNormalized(peakNm, state.T) / yMaxNorm * gh;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX, gy0);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(peakX, peakY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = lab.isDark ? '#fde68a' : '#b45309';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      const alignRight = peakX > gx0 + gw * 0.74;
      const peakTxt = `λmax=${Math.round(peakNm)} nm`;
      const peakTxtX = peakX + (alignRight ? -8 : 8);
      const nearVisLabel = showVisLabel && (alignRight
        ? (peakTxtX >= visLabelX - 24 && peakTxtX - 78 <= visLabelX + 24)
        : (peakTxtX <= visLabelX + 24 && peakTxtX + 78 >= visLabelX - 24));
      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.fillText(peakTxt, peakTxtX, Math.max(gy0 - gh + (nearVisLabel ? 26 : 18), peakY - 4));
      ctx.restore();

      // Bottom UV-Vis-IR Continuous Spectrum Bar (150..2500 nm)
      const barL = lab.toScreen(compact ? -4.0 : -5.1, compact ? -4.18 : -2.02);
      const barR = lab.toScreen(compact ? 4.0 : 5.6, compact ? -4.76 : -2.48);
      const bw = barR.x - barL.x;
      const bh = barR.y - barL.y;
      ctx.save();
      ctx.fillStyle = '#050811';
      ctx.beginPath();
      ctx.roundRect(barL.x, barL.y, bw, bh, 5);
      ctx.fill();

      const uVisL = (380 - minNm) / (maxNm - minNm);
      const uVisR = (750 - minNm) / (maxNm - minNm);
      const fullSpec = ctx.createLinearGradient(barL.x, 0, barR.x, 0);
      fullSpec.addColorStop(0.0, '#3b0764');
      fullSpec.addColorStop(uVisL * 0.95, '#7c3aed');
      fullSpec.addColorStop(uVisL, '#3b82f6');
      fullSpec.addColorStop((uVisL + uVisR) * 0.5, '#22c55e');
      fullSpec.addColorStop(uVisR, '#ef4444');
      fullSpec.addColorStop(Math.min(1, uVisR + 0.08), '#7f1d1d');
      fullSpec.addColorStop(1.0, '#1c1917');
      ctx.fillStyle = fullSpec;
      ctx.beginPath();
      ctx.roundRect(barL.x + 2, barL.y + 2, bw - 4, bh - 4, 4);
      ctx.fill();

      // Optional metal threshold marker needle on spectrum bar
      if (isPhoto) {
        const barThrX = barL.x + clamp((lambda0 - minNm) / (maxNm - minNm), 0, 1) * bw;
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(barThrX, barL.y - 3);
        ctx.lineTo(barThrX, barR.y + 3);
        ctx.stroke();
      }

      // Peak marker needle on spectrum bar
      const barPeakX = barL.x + clamp((peakNm - minNm) / (maxNm - minNm), 0, 1) * bw;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(barPeakX, barL.y - 4);
      ctx.lineTo(barPeakX, barR.y + 4);
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const shortSpectrumLabels = bw < 340;
      ctx.fillText(shortSpectrumLabels ? 'UV' : 'Morötesi', barL.x + bw * uVisL / 2, barR.y + 13);
      ctx.fillText(shortSpectrumLabels ? 'Gör.' : 'Görünür', barL.x + bw * ((uVisL + uVisR) * 0.5), barR.y + 13);
      ctx.fillText(shortSpectrumLabels ? 'IR' : 'Kızılötesi', barL.x + bw * 0.65, barR.y + 13);
      ctx.restore();

      // Compact Photoelectric Target Metal Mini-Cell (visible when lesson === 'photoelectric')
      if (isPhoto) {
        const cTL = lab.toScreen(compact ? -4.08 : -1.55, compact ? -2.98 : -1.16);
        const cBR = lab.toScreen(compact ? 4.08 : 5.85, compact ? -3.90 : -1.90);
        const cw = Math.max(20, cBR.x - cTL.x);
        const ch = Math.max(16, cBR.y - cTL.y);
        const midY = cTL.y + ch * 0.5;
        const plateX = cTL.x + Math.min(72, cw * 0.24);
        const emits = ekPeak > 0;
        const phCol = photonColorForNm(peakNm);

        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(9, 14, 28, 0.92)' : 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = emits ? 'rgba(14, 165, 233, 0.55)' : (lab.isDark ? 'rgba(148, 163, 184, 0.35)' : '#cbd5e1');
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cTL.x, cTL.y, cw, ch, 8);
        ctx.fill();
        ctx.stroke();

        // Animated incoming peak photons from left side onto target metal plate
        const beamStart = cTL.x + 12;
        const beamSpan = Math.max(4, plateX - beamStart - 6);
        for (let k = 0; k < 2; k++) {
          const u = (((state.glowPhase || 0) * 0.35 + k * 0.5) % 1 + 1) % 1;
          ctx.fillStyle = phCol;
          ctx.beginPath();
          ctx.arc(beamStart + u * beamSpan, midY + (k === 0 ? -4 : 4), 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Target metal electrode plate
        ctx.fillStyle = targetMetal.color;
        ctx.beginPath();
        ctx.roundRect(plateX - 4, cTL.y + 6, 8, Math.max(4, ch - 12), 3);
        ctx.fill();

        // Escaping photoelectrons when E_f > W₀
        const narrowCell = cw < 360;
        if (emits && cw > 190) {
          const eStart = plateX + 8;
          const eSpan = narrowCell ? Math.max(10, Math.min(42, cw * 0.13)) : Math.max(12, Math.min(82, cw * 0.18));
          for (let k = 0; k < 3; k++) {
            const u = (((state.glowPhase || 0) * (0.28 + clamp(ekPeak * 0.14, 0, 0.45)) + k / 3) % 1 + 1) % 1;
            const ex = eStart + u * eSpan;
            const ey = midY + (k - 1) * Math.min(6, ch * 0.16);
            ctx.fillStyle = PALETTE.cyan;
            ctx.globalAlpha = 1 - u * 0.55;
            ctx.beginPath();
            ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        const textX = emits && cw > 190
          ? plateX + (narrowCell ? Math.min(58, cw * 0.19) : Math.min(100, cw * 0.22))
          : plateX + 12;
        const maxTxtW = Math.max(20, cBR.x - textX - 10);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = emits ? (lab.isDark ? '#67e8f9' : '#0369a1') : (lab.isDark ? '#fde68a' : '#b45309');
        if (maxTxtW < 340) {
          const lineFont = cw < 320 ? '700 8.5px "JetBrains Mono", monospace' : '700 9px "JetBrains Mono", monospace';
          const lineGap = Math.max(5.5, Math.min(7.5, ch * 0.21));
          const cmp = emits ? '>' : '<';
          ctx.font = lineFont;
          drawRichCtxText(ctx, `${targetMetalKey} · E_f=${fmt(peakPhotonEV, 2)} ${cmp} W₀=${fmt(targetMetal.W0, 2)} eV`, textX, midY - lineGap, maxTxtW);
          drawRichCtxText(ctx, emits ? `e⁻ sökülür (Eₖ=${fmt(ekPeak, 2)} eV)` : 'Tepe foton eşik altında', textX, midY + lineGap, maxTxtW);
        } else {
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          const headline = emits
            ? `${targetMetalKey} · E_f=${fmt(peakPhotonEV, 2)} eV > W₀=${fmt(targetMetal.W0, 2)} eV · e⁻ sökülür (Eₖ=${fmt(ekPeak, 2)} eV)`
            : `${targetMetalKey} · E_f=${fmt(peakPhotonEV, 2)} eV < W₀=${fmt(targetMetal.W0, 2)} eV · Tepe foton eşik altında`;
          drawRichCtxText(ctx, headline, textX, midY, maxTxtW);
        }
        ctx.restore();
      }

      lab.queueLabel(`Oyuk fırın · ${state.T} K`, furX, furY + 1.64, { color: bbColor });
      lab.queueLabel(`Tepe · ${fmt(peakNm, 0)} nm`, compact ? 2.25 : furX, compact ? 2.5 : -1.25, { color: PALETTE.amber });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.5, 2.5, 6.5], [0, 1.57, 0], 1.25);
      vp.makeStudioBench(5.2, 2.6, 0);
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const ceramicMat = pbrMat(vp, 'ceramic');
      const addSolid = (geo, mat, x, y, z, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        vp.simRoot.add(m);
        return m;
      };

      // Tiered cast-iron furnace plinth with leveling feet, flange bolts & front control console
      const stand = addSolid(vp.track(new THREE.BoxGeometry(2.44, 0.19, 1.94)), ironMat, -0.4, 0.145, 0);
      addSolid(vp.track(new THREE.BoxGeometry(2.14, 0.08, 1.68)), darkMat, -0.4, 0.28, 0);
      addContactAO(vp, vp.simRoot, -0.4, 0.004, 0, 2.78, 2.26);
      const footGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 14));
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 6));
      for (const fx of [-1.46, 0.66]) {
        for (const fz of [-0.82, 0.82]) {
          addSolid(footGeo, brassMat, fx, 0.03, fz);
          addSolid(boltGeo, steelMat, fx, 0.255, fz, false);
        }
      }
      for (const cx of [-0.86, 0.06]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.24, 0.56, 1.48)), ironMat, cx, 0.56, 0);
      }
      addSolid(vp.track(new THREE.BoxGeometry(1.18, 0.16, 0.12)), darkMat, -0.4, 0.16, 0.98);
      const knobGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.062, 0.08, 16));
      for (const kx of [-0.74, -0.42]) {
        const kn = addSolid(knobGeo, brassMat, kx, 0.16, 1.05, false);
        kn.rotation.x = Math.PI / 2;
      }
      const pwrLedMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8, roughness: 0.2 }));
      const pwrLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.028, 10, 8)), pwrLedMat);
      pwrLed.position.set(-0.08, 0.16, 1.05);
      vp.simRoot.add(pwrLed);

      // Insulated cavity furnace drum, rear refractory cap, power junction box & 5 copper cooling coils
      const casing = addSolid(vp.track(new THREE.CylinderGeometry(0.95, 0.95, 1.46, 40)), steelMat, -0.4, 1.25, 0);
      casing.rotation.z = Math.PI / 2;
      const rearCap = addSolid(vp.track(new THREE.CylinderGeometry(0.86, 0.95, 0.14, 32)), darkMat, -1.19, 1.25, 0);
      rearCap.rotation.z = Math.PI / 2;
      addSolid(vp.track(new THREE.BoxGeometry(0.18, 0.44, 0.46)), ironMat, -1.32, 1.25, 0);
      for (const lz of [-0.12, 0.12]) {
        const ins = addSolid(vp.track(new THREE.CylinderGeometry(0.045, 0.052, 0.12, 12)), ceramicMat, -1.45, 1.25, lz);
        ins.rotation.z = Math.PI / 2;
        const lug = addSolid(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 10)), copperMat, -1.53, 1.25, lz);
        lug.rotation.z = Math.PI / 2;
      }
      for (const cx of [-0.96, -0.68, -0.4, -0.12, 0.16]) {
        const ring = addSolid(vp.track(new THREE.TorusGeometry(0.975, 0.042, 12, 36)), copperMat, cx, 1.25, 0);
        ring.rotation.y = Math.PI / 2;
      }
      for (const mz of [-0.96, 0.96]) {
        const pipe = addSolid(vp.track(new THREE.CylinderGeometry(0.034, 0.034, 1.32, 12)), brassMat, -0.4, 1.56, mz);
        pipe.rotation.z = Math.PI / 2;
      }
      const topVentGeo = vp.track(new THREE.BoxGeometry(0.05, 0.12, 0.42));
      for (const vx of [-0.82, -0.61, -0.19, 0.02]) {
        addSolid(topVentGeo, darkMat, vx, 2.24, 0);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.048, 0.064, 0.24, 14)), brassMat, -0.4, 2.29, 0);

      // Stepped front brass aperture flange, retaining studs & glowing blackbody core
      const collar = addSolid(vp.track(new THREE.TorusGeometry(0.62, 0.06, 12, 32)), ceramicMat, 0.34, 1.25, 0);
      collar.rotation.y = Math.PI / 2;
      const flange = addSolid(vp.track(new THREE.TorusGeometry(0.46, 0.09, 14, 32)), brassMat, 0.38, 1.25, 0);
      flange.rotation.y = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const stBolt = addSolid(boltGeo, steelMat, 0.455, 1.25 + 0.47 * Math.sin(a), 0.47 * Math.cos(a), false);
        stBolt.rotation.z = Math.PI / 2;
      }
      const coreMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xff9933, emissive: 0xff6600, emissiveIntensity: 0.95, roughness: 0.15
      }));
      const core = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.42, 28, 20)), coreMat);
      core.scale.set(0.11, 1, 1);
      core.position.set(0.35, 1.25, 0);
      vp.simRoot.add(core);
      const heaterLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.032, 10, 8)), coreMat);
      heaterLed.position.set(0.06, 0.16, 1.05);
      vp.simRoot.add(heaterLed);

      // Front-mounted analog pyrometer dial gauge
      addSolid(vp.track(new THREE.BoxGeometry(0.14, 0.14, 0.22)), darkMat, -0.4, 1.08, 0.94);
      const pyroGauge = addDialGauge(vp, vp.simRoot, -0.4, 1.08, 1.07, 0.25, 0);

      // Precision brass collimator spectrometer & turret detector on right
      addSolid(vp.track(new THREE.CylinderGeometry(0.42, 0.48, 0.11, 24)), ironMat, 1.65, 0.055, 0);
      addContactAO(vp, vp.simRoot, 1.65, 0.004, 0, 1.16, 1.16);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addSolid(boltGeo, brassMat, 1.65 + 0.34 * Math.cos(a), 0.125, 0.34 * Math.sin(a), false);
      }
      const specPost = addSolid(vp.track(new THREE.CylinderGeometry(0.065, 0.085, 1.02, 16)), darkMat, 1.65, 0.60, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.115, 0.09, 16)), brassMat, 1.65, 0.76, 0);
      addSolid(vp.track(new THREE.BoxGeometry(0.28, 0.12, 0.32)), ironMat, 1.65, 1.09, 0);
      const specBarrel = addSolid(vp.track(new THREE.CylinderGeometry(0.14, 0.19, 0.86, 20)), brassMat, 1.56, 1.25, 0);
      specBarrel.rotation.z = Math.PI / 2;
      const slitRing = addSolid(vp.track(new THREE.TorusGeometry(0.185, 0.032, 10, 24)), ironMat, 1.13, 1.25, 0);
      slitRing.rotation.y = Math.PI / 2;
      const focusRing = addSolid(vp.track(new THREE.CylinderGeometry(0.20, 0.20, 0.11, 18)), darkMat, 1.46, 1.25, 0);
      focusRing.rotation.z = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.27, 0.29, 0.34, 24)), ironMat, 2.04, 1.25, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.23, 0.24, 0.06, 24)), brassMat, 2.04, 1.44, 0);
      const detStub = addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.24, 16)), copperMat, 2.34, 1.25, 0);
      detStub.rotation.z = Math.PI / 2;

      // Dual-layered glowing blackbody radiation beam cone
      const beamMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xff9933, emissive: 0xff6600, emissiveIntensity: 0.88, transparent: true, opacity: 0.62, depthWrite: false
      }));
      const beam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.26, 0.78, 18)), beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0.76, 1.25, 0);
      const beamOuterMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xff9933, emissive: 0xff6600, emissiveIntensity: 0.55, transparent: true, opacity: 0.22, depthWrite: false
      }));
      const beamOuter = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.40, 0.76, 18)), beamOuterMat);
      beamOuter.rotation.z = Math.PI / 2;
      beamOuter.position.set(0.76, 1.25, 0);
      vp.simRoot.add(beam, beamOuter);

      // Rear dual-post riser gantry supporting Planck spectrum display
      for (const dx of [-0.62, 1.12]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.044, 2.36, 12)), steelMat, dx, 1.18, -0.96);
        addSolid(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 0.06, 14)), ironMat, dx, 0.03, -0.96);
      }
      addSolid(vp.track(new THREE.BoxGeometry(1.92, 0.06, 0.06)), darkMat, 0.25, 2.34, -0.96);
      addSolid(vp.track(new THREE.BoxGeometry(0.06, 0.06, 0.96)), darkMat, 0.25, 2.34, -0.48);

      const display = addInstrumentDisplay(vp, vp.simRoot, [0.25, 2.96, 0], 2.75);
      const _simPtLight = new THREE.PointLight(0xa78bfa, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      const ctx3D = { stand, casing, flange, specPost, specBarrel, core, coreMat, beam, beamMat, beamOuterMat, pyroNeedle: pyroGauge?.needle, display };
      this._ctx3D = ctx3D;
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D?.coreMat) return;
      const {plot, metrics} = this.measure(state);
      const compare = Boolean(plot.secondaryFn);
      const photo = state.lesson === 'photoelectric';
      ctx3D.display.paint([state.T, compare, state.lesson, photo && state.targetMetal].join('/'), (g) => {
        g.fillStyle = '#e2e8f0';
        g.font = '600 24px system-ui';
        g.fillText('Tayf  ·  ' + fmt(plot.point.x, 0) + ' nm', 28, 39, 190);
        g.fillStyle = '#fbbf24';
        const detail = photo ? state.targetMetal + ' · Eₖ ' + metrics[4].value + ' eV'
          : state.lesson === 'advanced' ? metrics[4].value + ' kW/m²'
          : compare ? 'Planck + klasik' : 'Planck';
        g.fillText(detail, 240, 39, 245);
        g.strokeStyle = '#64748b';
        g.strokeRect(30, 57, 450, 170);
        g.save();
        g.beginPath();
        g.rect(30, 57, 450, 170);
        g.clip();
        const xFor = nm => 30 + 450 * (nm - plot.xMin) / (plot.xMax - plot.xMin);
        const yFor = value => 227 - 157 * value / plot.yMax;
        const trace = (curve, color, dash) => {
          g.strokeStyle = color;
          g.lineWidth = 3;
          g.setLineDash(dash);
          g.beginPath();
          for (let i = 0; i <= 150; i++) {
            const nm = plot.xMin + (plot.xMax - plot.xMin) * i / 150;
            g[i ? 'lineTo' : 'moveTo'](xFor(nm), yFor(curve(nm)));
          }
          g.stroke();
          g.setLineDash([]);
        };
        if (photo) {
          const threshold = xFor(CONST.hc_eVnm / (METALS[state.targetMetal] || METALS.Na).W0);
          g.strokeStyle = '#fbbf24';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(threshold, 57);
          g.lineTo(threshold, 227);
          g.stroke();
        }
        trace(plot.curveFn, '#5eead4', []);
        if (compare) trace(plot.secondaryFn, '#fb7185', [8, 6]);
        g.fillStyle = '#fbbf24';
        g.beginPath();
        g.arc(xFor(plot.point.x), yFor(plot.point.y), 5, 0, 2 * Math.PI);
        g.fill();
        g.restore();
      });
      const [r, g, b] = kelvinToBlackbodyRGB(state.T);
      const colHex = (r << 16) | (g << 8) | b;
      ctx3D.coreMat.color.setHex(colHex);
      ctx3D.coreMat.emissive.setHex(colHex);
      ctx3D.coreMat.emissiveIntensity = 0.55 + ((state.T - 1500) / 6500) * 1.15;
      if (ctx3D.beamMat) {
        ctx3D.beamMat.color.setHex(colHex);
        ctx3D.beamMat.emissive.setHex(colHex);
      }
      if (ctx3D.beamOuterMat) {
        ctx3D.beamOuterMat.color.setHex(colHex);
        ctx3D.beamOuterMat.emissive.setHex(colHex);
      }
      if (ctx3D.pyroNeedle) {
        const frac = clamp((state.T - 1500) / 6500, 0, 1);
        ctx3D.pyroNeedle.rotation.z = 2.0 - frac * 4.0;
      }
    },
    render3D(vp, ctxOrState, maybeState) {
      const hasSecond = maybeState && typeof maybeState === 'object';
      const ctx3D = hasSecond ? (ctxOrState?.coreMat ? ctxOrState : (maybeState?.coreMat ? maybeState : (this._ctx3D || vp?._ctx3D))) : (this._ctx3D || vp?._ctx3D);
      const state = hasSecond ? (ctxOrState?.coreMat ? maybeState : ctxOrState) : ctxOrState;
      if (!ctx3D || !state) return;
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const peakNm = WIEN_NM_K / state.T;
      const sigma = 5.670374e-8;
      const powerKWm2 = (sigma * Math.pow(state.T, 4)) / 1000;
      const bandLabel = peakNm < 380 ? 'Morötesi' : peakNm <= 750 ? 'Görünür Bölge' : 'Kızılötesi';
      const peakPhotonEV = CONST.hc_eVnm / peakNm;

      const detail = state.lesson === 'advanced';
      const isPhoto = state.lesson === 'photoelectric';
      const targetMetal = METALS[state.targetMetal] || METALS.Na;
      const ekPeak = Math.max(0, peakPhotonEV - targetMetal.W0);
      const metrics = isPhoto
        ? [
            { label: 'Sıcaklık', value: fmt(state.T, 0), unit: 'K' },
            { label: 'Tepe Dalga Boyu', value: fmt(peakNm, 0), unit: 'nm' },
            { label: 'Tepe Foton Enerjisi', value: fmt(peakPhotonEV, 2), unit: 'eV' },
            { label: 'Bağlanma Enerjisi W₀', value: fmt(targetMetal.W0, 2), unit: 'eV' },
            { label: 'Tepe Fotoelektron Eₖ', value: fmt(ekPeak, 2), unit: 'eV' },
            { label: 'Fotoelektrik Durum', value: ekPeak > 0 ? 'Elektron Sökülür' : 'Eşik Altında', unit: '' }
          ]
        : [
            { label: 'Sıcaklık', value: fmt(state.T, 0), unit: 'K' },
            { label: 'Tepe Dalga Boyu', value: fmt(peakNm, 0), unit: 'nm' },
            { label: 'Tepe Bölgesi', value: bandLabel, unit: '' }
          ];
      if (detail) {
        metrics.push(
          { label: 'Tepe Foton Enerjisi', value: fmt(peakPhotonEV, 2), unit: 'eV' },
          { label: 'Işıma Akısı', value: fmt(powerKWm2, 0), unit: 'kW/m²' }
        );
      }
      return {
        metrics,
        headers: isPhoto
          ? ['Sıcaklık (K)', 'Metal', 'λ_max (nm)', 'E_f (eV)', 'W₀ (eV)', 'Eₖ (eV)']
          : (detail
            ? ['Sıcaklık (K)', 'Tepe Dalga Boyu (nm)', 'Tayf Bölgesi', 'Tepe Foton Enerjisi (eV)', 'Işıma Akısı (kW/m²)']
            : ['Sıcaklık (K)', 'Tepe Dalga Boyu (nm)', 'Tayf Bölgesi']),
        row: isPhoto
          ? [fmt(state.T, 0), targetMetal.name, fmt(peakNm, 0), fmt(peakPhotonEV, 2), fmt(targetMetal.W0, 2), fmt(ekPeak, 2)]
          : (detail
            ? [fmt(state.T, 0), fmt(peakNm, 0), bandLabel, fmt(peakPhotonEV, 2), fmt(powerKWm2, 0)]
            : [fmt(state.T, 0), fmt(peakNm, 0), bandLabel]),
        plot: {
          title: 'Planck ve Klasik Karşılaştırma',
          xLabel: 'Dalga Boyu (nm)',
          yLabel: 'Bağıl ışıma',
          xMin: SPECTRUM_MIN,
          xMax: SPECTRUM_MAX,
          yMin: 0,
          yMax: 1.35,
          color: PALETTE.emerald,
          curveFn: (nm) => planckNormalized(nm, state.T),
          primaryLabel: 'Planck',
          secondaryLabel: 'Rayleigh–Jeans',
          secondaryFn: state.modelModu === 'karsilastir'
            ? (nm) => rayleighJeansNormalized(nm, state.T)
            : undefined,
          secondaryColor: PALETTE.red,
          point: { x: peakNm, y: planckNormalized(peakNm, state.T) }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.4.2 — Fotoelektrik Olayı
  // =========================================================================
  {
    code: 'FİZ.12.4.2',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Fotoelektrik Etki ve Foton',
    skill: 'FBAB7 • Deney Tasarımı',
    outcome: 'Metal yüzeyden elektron sökülmesi için eşik dalga boyu/frekansını, maksimum kinetik enerjiyi ve kesme gerilimini deneysel olarak analiz eder.',
    context: 'Güneş panelleri, fotoselli kapılar ve dijital kamera sensörleri ışığın tanecikli foton doğasına dayanan fotoelektrik olayla çalışır.',
    steps: [
      'Tahmin Et: Elektron koparmayan bir ışık renginde ışık şiddetini artırırsan akım başlar mı? Kopma başladıktan sonra şiddet neyi değiştirir?',
      'Gözle: Katot metali, dalga boyu, ışık şiddeti ve üreteç gerilimini ayrı ayrı değiştirip fotoakımı ve kesme gerilimini kaydet.',
      'Açıkla: Frekansı ve ışık şiddetini ayrı ayrı değiştirdiğinde elektron sayısı ve enerjisi için hangi sonuçlara ulaştın?'
    ],
    misconception: 'Işık şiddetini artırmanın sökülen elektronların kinetik enerjisini artıracağı sanılır; oysa Eₖ,max yalnızca foton frekansına (λ) ve metalin bağlanma enerjisine (W₀) bağlıdır.',
    boundary: 'Tek renkli ışık ve düzgün elektrik alan kullanılır. Fotoelektronların başlangıç enerjileri 0 ile Eₖ,max arasında düzgün dağılır ve hareket elektrotlara dik kabul edilir. Fotoakım ölçeği şematiktir.',
    legend: [
      { color: PALETTE.violet, label: 'Gelen Fotonlar' },
      { color: PALETTE.cyan, label: 'Fotoelektronlar' },
      { color: PALETTE.amber, label: 'Üreteç Gerilimi' }
    ],
    controls: [
      {
        id: 'metal',
        type: 'select',
        label: 'Katot Metali',
        default: 'Na',
        options: [
          { value: 'Cs', label: 'Sezyum (W₀ = 2,14 eV)' },
          { value: 'Na', label: 'Sodyum (W₀ = 2,28 eV)' },
          { value: 'Zn', label: 'Çinko (W₀ = 4,30 eV)' },
          { value: 'Pt', label: 'Platin (W₀ = 5,65 eV)' }
        ]
      },
      { id: 'lambda', label: 'Dalga Boyu', min: 180, max: 680, step: 5, default: 360, unit: 'nm' },
      { id: 'intensity', label: 'Işık Şiddeti', min: 0, max: 100, step: 5, default: 60, unit: '%' },
      { id: 'voltage', label: 'Üreteç Gerilimi', min: -4.0, max: 4.0, step: 0.1, default: 0.0, unit: 'V' }
    ],
    presets: [
      { label: 'Sodyum – Morötesi', values: { metal: 'Na', lambda: 340, intensity: 70, voltage: 0.0 } },
      { label: 'Eşik Altı', values: { metal: 'Na', lambda: 620, intensity: 100, voltage: 0.0 } },
      { label: 'Kesme Gerilimi', values: { metal: 'Cs', lambda: 320, intensity: 80, voltage: -1.8 } }
    ],
    probe: {
      question: 'Bağlanma enerjisi W₀ = 2,3 eV olan sodyum metale 4,1 eV enerjili fotonlar düşürülüyor. Fotoelektrik akımı tamamen durdurmak için gereken kesme gerilimi kaç Volt’tur?',
      options: ['1,8 V', '2,3 V', '4,1 V', '6,4 V'],
      correct: 0,
      explanation: 'Foton enerjisinin bağlanma enerjisini aşan kısmı fotoelektronlara maksimum kinetik enerji olarak aktarılır (4,1 − 2,3 = 1,8 eV); bu elektronları durdurmak için 1,8 V kesme gerilimi gerekir.'
    },
    _photoelectricScene(state) {
      return {
        ...photoelectricReading(state),
        beamColor: photonColorForNm(state.lambda),
        beamLevel: state.intensity / 100,
        cathodeX: CATHODE_X,
        anodeX: ANODE_X
      };
    },
    init(state) {
      state.electrons = [];
      state.spawnAcc = 0;
    },
    onControlChange(state) {
      this.init(state);
    },
    update(state, dt) {
      const { ekMax } = photoelectricReading(state);
      const nextRand = () => {
        state._rng = (((state._rng >>> 0) || 0x13579bdf) * 1664525 + 1013904223) >>> 0;
        return state._rng / 4294967296;
      };
      if (ekMax > 0) {
        state.spawnAcc += state.intensity / 100 * 14 * dt;
        while (state.spawnAcc >= 1) {
          state.spawnAcc -= 1;
          const energy = ekMax * nextRand();
          state.electrons.push({ x: CATHODE_X, y: (nextRand() - 0.5) * 1.5,
            vx: ELECTRON_SPEED_SCALE * Math.sqrt(energy) });
        }
      }
      const acceleration = ELECTRON_SPEED_SCALE ** 2 * state.voltage / (2 * (ANODE_X - CATHODE_X));
      for (let i = state.electrons.length - 1; i >= 0; i--) {
        const electron = state.electrons[i];
        const turnTime = acceleration < 0 && electron.vx > 0 ? -electron.vx / acceleration : Infinity;
        const travel = Math.min(dt, turnTime);
        const furthest = electron.x + electron.vx * travel + 0.5 * acceleration * travel ** 2;
        electron.x += electron.vx * dt + 0.5 * acceleration * dt ** 2;
        electron.vx += acceleration * dt;
        if (furthest >= ANODE_X - 1e-12 || electron.x < CATHODE_X) state.electrons.splice(i, 1);
      }
      if (state.electrons.length > 96) state.electrons.splice(0, state.electrons.length - 96);
    },
    render2D(lab, state) {
      // The lamp housing and gauge have a minimum size in screen pixels.
      const stageHeight = lab.height - lab.insets.top - lab.insets.bottom;
      lab.setView(0, 0, 8, '', stageHeight < 340 ? 7.45 : 6.95);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const { metal: mInfo, ekMax, currentMA } = photoelectricReading(state);
      const rayCol = photonColorForNm(state.lambda);

      // Ground apparatus on photorealistic laboratory bench (sized cleanly inside external circuit leads)
      lab.drawLabBench(-1.58, -3.35, 3.35, { thickness: 0.30, ticks: false });

      // Insulated ceramic/rubber cradles supporting the quartz vacuum tube on the bench
      [-2.05, 2.05].forEach((sx) => {
        const pTop = lab.toScreen(sx, -1.28);
        const pBot = lab.toScreen(sx, -1.58);
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pTop.x - 10, pTop.y, 20, pBot.y - pTop.y, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Volumetric glowing light cone from tunable UV/visible lamp onto curved cathode
      const lampOrigin = lab.toScreen(0.05, 2.55);
      const cathTop = lab.toScreen(-2.35, 0.92);
      const cathBot = lab.toScreen(-2.35, -0.92);
      ctx.save();
      const coneGrad = ctx.createLinearGradient(lampOrigin.x, lampOrigin.y, cathTop.x, (cathTop.y + cathBot.y) * 0.5);
      coneGrad.addColorStop(0, rayCol);
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coneGrad;
      ctx.globalAlpha = (state.intensity / 100) * 0.24;
      ctx.beginPath();
      ctx.moveTo(lampOrigin.x - 10, lampOrigin.y - 6);
      ctx.lineTo(lampOrigin.x + 12, lampOrigin.y + 8);
      ctx.lineTo(cathBot.x, cathBot.y);
      ctx.lineTo(cathTop.x, cathTop.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Evacuated quartz glass vacuum tube capsule with realistic thickness & specular glare
      const tL = lab.toScreen(-3.18, 1.32);
      const tR = lab.toScreen(3.18, -1.32);
      const tubeW = tR.x - tL.x;
      const tubeH = tR.y - tL.y;
      ctx.save();
      // Subtle internal vacuum glass shading
      const vacGrad = ctx.createLinearGradient(0, tL.y, 0, tR.y);
      if (lab.isDark) {
        vacGrad.addColorStop(0, 'rgba(186, 230, 253, 0.18)');
        vacGrad.addColorStop(0.25, 'rgba(15, 23, 42, 0.42)');
        vacGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.54)');
        vacGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      } else {
        vacGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
        vacGrad.addColorStop(0.35, 'rgba(186, 230, 253, 0.22)');
        vacGrad.addColorStop(1, 'rgba(14, 165, 233, 0.18)');
      }
      ctx.fillStyle = vacGrad;
      lab._roundRect(ctx, tL.x, tL.y, tubeW, tubeH, tubeH * 0.48);
      ctx.fill();

      // Double-wall borosilicate quartz outline
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.8;
      lab._roundRect(ctx, tL.x, tL.y, tubeW, tubeH, tubeH * 0.48);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.1;
      const wall = Math.min(3.5, tubeH * 0.2);
      lab._roundRect(ctx, tL.x + wall, tL.y + wall, tubeW - 2 * wall, tubeH - 2 * wall, (tubeH - 2 * wall) * 0.48);
      ctx.stroke();

      // Curved specular glass glare highlight along upper wall
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tL.x + tubeH * 0.46, tL.y + 10);
      ctx.lineTo(tR.x - tubeH * 0.46, tL.y + 10);
      ctx.stroke();

      // Brass vacuum end-flange feedthrough collars on left & right domes
      [-3.18, 3.18].forEach((ex, idx) => {
        const ep = lab.toScreen(ex, 0);
        const fGrad = ctx.createLinearGradient(0, ep.y - 16, 0, ep.y + 16);
        fGrad.addColorStop(0, '#78350f');
        fGrad.addColorStop(0.45, '#fde68a');
        fGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = fGrad;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(idx === 0 ? ep.x - 10 : ep.x, ep.y - 14, 10, 28, 3);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      // Curved concave metallic cathode plate (C) on left
      const cathC = lab.toScreen(-2.42, 0);
      const cathH = 0.96 * lab.scale;
      ctx.save();
      // Active photo-excitation sheen when E_photon > W0
      if (ekMax > 0 && state.intensity > 0) {
        const exGlow = ctx.createRadialGradient(cathC.x + 6, cathC.y, 4, cathC.x + 6, cathC.y, cathH * 0.95);
        exGlow.addColorStop(0, rayCol);
        exGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = exGlow;
        ctx.globalAlpha = 0.25 + (state.intensity / 100) * 0.22;
        ctx.beginPath();
        ctx.arc(cathC.x + 6, cathC.y, cathH * 0.95, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Concave curved metallic cathode arc
      ctx.strokeStyle = mInfo.color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cathC.x + 12, cathC.y - cathH);
      ctx.quadraticCurveTo(cathC.x - 14, cathC.y, cathC.x + 12, cathC.y + cathH);
      ctx.stroke();
      // Specular metallic inner reflection on cathode
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cathC.x + 11, cathC.y - cathH + 4);
      ctx.quadraticCurveTo(cathC.x - 10, cathC.y, cathC.x + 11, cathC.y + cathH - 4);
      ctx.stroke();

      // Cathode support stem to left feedthrough
      const stemL = lab.toScreen(-3.18, 0);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(stemL.x, stemL.y);
      ctx.lineTo(cathC.x - 2, cathC.y);
      ctx.stroke();

      // Collector Anode plate & stem on right (A)
      const anodC = lab.toScreen(2.46, 0);
      const stemR = lab.toScreen(3.18, 0);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(anodC.x + 4, anodC.y);
      ctx.lineTo(stemR.x, stemR.y);
      ctx.stroke();

      const anGrad = ctx.createLinearGradient(anodC.x - 6, anodC.y - cathH, anodC.x + 6, anodC.y + cathH);
      anGrad.addColorStop(0, '#cbd5e1');
      anGrad.addColorStop(0.5, '#64748b');
      anGrad.addColorStop(1, '#334155');
      ctx.fillStyle = anGrad;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(anodC.x - 5, anodC.y - cathH * 0.92, 10, cathH * 1.84, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Incident photon light rays hitting curved cathode from glowing tunable lamp
      const rayCount = Math.ceil(state.intensity / 25);
      for (let i = 0; i < rayCount; i++) {
        const offset = (i - (rayCount - 1) * 0.5) * 0.34;
        lab.drawLightRay(-0.08 + offset * 0.65, 2.52, -2.36, offset, { color: rayCol });
      }
      // Glowing tunable monochromator lamp housing + glowing aperture bloom
      lab.drawLaserHousing(0.08, 2.66, Math.atan2(-2.52, -2.32), state.intensity > 0 ? rayCol : PALETTE.slate);
      const lAp = lab.toScreen(-0.02, 2.54);
      ctx.save();
      const lampGlow = ctx.createRadialGradient(lAp.x, lAp.y, 1, lAp.x, lAp.y, 20);
      lampGlow.addColorStop(0, '#ffffff');
      lampGlow.addColorStop(0.35, rayCol);
      lampGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lampGlow;
      ctx.globalAlpha = 0.85 * state.intensity / 100;
      ctx.beginPath();
      ctx.arc(lAp.x, lAp.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Flying glowing photoelectrons with subtle velocity trails inside vacuum tube
      ctx.save();
      for (const el of state.electrons) {
        const p = lab.toScreen(el.x, el.y);
        // Subtle motion trail behind electron
        const tx = p.x - clamp(el.vx * 3.8, -18, 18);
        const ty = p.y;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Outer radial glow
        const eGlow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 10);
        eGlow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
        eGlow.addColorStop(0.45, 'rgba(6, 182, 212, 0.55)');
        eGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = eGlow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();

        // Crisp electron core
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // External circuit wiring from brass feedthroughs to variable DC supply & ammeter
      const wCath = lab.toScreen(-3.26, 0);
      const wAnod = lab.toScreen(3.26, 0);
      const wMidL = lab.toScreen(-3.65, 0);
      const wMidR = lab.toScreen(3.65, 0);
      const wBotL = lab.toScreen(-3.65, -2.52);
      const wBotR = lab.toScreen(3.65, -2.52);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(wCath.x, wCath.y);
      ctx.lineTo(wMidL.x, wMidL.y);
      ctx.lineTo(wBotL.x, wBotL.y);
      ctx.lineTo(wBotR.x, wBotR.y);
      ctx.lineTo(wMidR.x, wMidR.y);
      ctx.lineTo(wAnod.x, wAnod.y);
      ctx.stroke();

      // Adjustable DC power supply module on bottom-left wire with live polarity
      const batP = lab.toScreen(-1.35, -2.52);
      ctx.fillStyle = lab.isDark ? '#18181b' : '#f1f5f9';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(batP.x - 42, batP.y - 18, 84, 36, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lab.isDark ? '#fbbf24' : '#92400e';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const signStr = state.voltage > 0.01 ? '+' : '';
      ctx.fillText(`${signStr}${fmt(state.voltage, 1)} V`, batP.x, batP.y);
      // Dynamic + / - polarity indicators on left & right terminals of DC supply
      ctx.font = '700 11px "Outfit", sans-serif';
      const rightPos = state.voltage >= 0;
      ctx.fillStyle = rightPos ? PALETTE.blue : PALETTE.red;
      ctx.fillText(rightPos ? '−' : '+', batP.x - 52, batP.y - 10);
      ctx.fillStyle = rightPos ? PALETTE.red : PALETTE.blue;
      ctx.fillText(rightPos ? '+' : '−', batP.x + 52, batP.y - 10);
      ctx.restore();

      lab.queueLabel(`Katot (${state.metal})`, -2.5, 1.56, { color: mInfo.color });
      lab.queueLabel('Anot', 2.5, 1.56, { color: c.textMuted });

      lab.drawAnalogGauge(1.45, -2.52, 0.70, currentMA, 12.0, 'I', 'mA', currentMA > 0 ? PALETTE.emerald : PALETTE.red, false);

      // Direct drag handles on lamp housing (to sweep lambda) and DC power supply (to sweep voltage) directly on canvas
      lab.registerScrubHandle('lamp_lambda', 0.08, 2.66, (dx, _dy, start) => {
        state.lambda = clamp(Math.round((start + dx * 0.8) / 5) * 5, 180, 680);
        if (state.syncUI) state.syncUI();
      }, { radius: 24, color: rayCol, getValue: () => state.lambda, hint: `${state.lambda} nm` });

      lab.registerScrubHandle('psu_voltage', -1.35, -2.52, (dx, _dy, start) => {
        state.voltage = clamp(Math.round((start + dx * 0.05) * 10) / 10, -4.0, 4.0);
        if (state.syncUI) state.syncUI();
      }, { radius: 22, color: PALETTE.amber, getValue: () => state.voltage, hint: `${fmt(state.voltage, 1)} V` });
    },
    measure(state) {
      const { metal, ePhoton, ekMax, currentMA } = photoelectricReading(state);
      const lambda0 = CONST.hc_eVnm / metal.W0;
      const frequency = CONST.c / (state.lambda * 1e-9) * 1e-14;
      const stopping = ekMax > 0 ? fmt(-ekMax, 2) : '—';

      return {
        metrics: [
          { label: 'Foton Enerjisi E_f', value: fmt(ePhoton, 2), unit: 'eV' },
          { label: 'Eₖ,max', value: fmt(ekMax, 2), unit: 'eV' },
          { label: 'Kesme Gerilimi', value: stopping, unit: ekMax > 0 ? 'V' : '' },
          { label: 'Eşik Dalga Boyu λ₀', value: fmt(lambda0, 0), unit: 'nm' },
          { label: 'Fotoakım I', value: fmt(currentMA, 2), unit: 'mA' }
        ],
        headers: ['Metal', 'λ (nm)', 'E_foton (eV)', 'W₀ (eV)', 'Eₖ,max (eV)', 'V_kesme (V)', 'V_{anot−katot} (V)', 'I (mA)'],
        row: [metal.name, fmt(state.lambda, 0), fmt(ePhoton, 2), fmt(metal.W0, 2), fmt(ekMax, 2), stopping, fmt(state.voltage, 1), fmt(currentMA, 2)],
        plot: {
          title: 'Maksimum Kinetik Enerji',
          xLabel: 'Frekans (10¹⁴ Hz)',
          yLabel: 'Eₖ (eV)',
          xMin: 4,
          xMax: 17,
          yMin: 0,
          yMax: 5.5,
          color: PALETTE.cyan,
          curveFn: (f14) => Math.max(0, CONST.hc_eVnm * f14 * 1e5 / CONST.c - metal.W0),
          point: { x: frequency, y: ekMax }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.4.3 — Fotoelektrik Etkinin Teknoloji Uygulamaları
  // =========================================================================
  {
    code: 'FİZ.12.4.3',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Fotoelektrik Etkinin Uygulamaları',
    skill: 'FBAB13 • Bilimsel Sorgulama',
    outcome: 'Fotosel kapı, fotovoltaik güneş paneli ve akıllı sokak aydınlatması düzeneklerini inceleyerek fotoelektrik etkinin günlük teknoloji uygulamalarındaki çalışma ilkelerini değerlendirir.',
    context: 'Otomatik açılan alışveriş merkezi kapıları, çatılardaki güneş panelleri ve hava karardığında kendiliğinden yanan sokak lambaları ışık enerjisinin elektrik sinyaline dönüştürülmesine dayanır.',
    steps: [
      'Tahmin Et: Güneş paneli, fotoselli kapı ve akıllı sokak lambasının çalışmasını ışığın ısısı mı, yoksa kesim dalga boyunun altındaki fotonlar mı sağlar?',
      'Gözle: Üç uygulamayı sırayla seç; dalga boyunu silisyum eşiği (~1100 nm) çevresinde, ışık şiddetini ve engel konumunu değiştirerek tepkileri izle.',
      'Açıkla: Aynı fotoelektrik ilkenin kapıda anahtarlama, sokak lambasında ters mantıkla röle kontrolü ve panelde elektrik üretimi için nasıl kullanıldığını açıkla.'
    ],
    misconception: 'Güneş pillerinin çalışması için güneşin yalnızca ısıtmasının yeterli olduğu veya sokak lambalarının her ışık renginde aynı elektrik sinyalini ürettiği sanılır; oysa cihazlar yalnızca eşik enerjiyi aşan fotonlara yanıt verir.',
    boundary: 'Silisyum için yaklaşık 1100 nm kesim dalga boyu ve şematik tayf yanıtı kullanılır. Röleler algılayıcı akımını karşılaştırır. Kapı ve lamba harici kaynaktan, panel sabit gerilimli yük modelinden beslenir.',
    sources: [
      { label: 'OpenStax · Fotoelektrik etki ve eşik dalga boyu', url: 'https://openstax.org/books/university-physics-volume-3/pages/6-2-photoelectric-effect' }
    ],
    legend: [
      { color: PALETTE.amber, label: 'Gelen Işık' },
      { color: PALETTE.emerald, label: 'Fotosel Akımı ve Güç' },
      { color: PALETTE.cyan, label: 'Algılayıcı ve Röle' }
    ],
    controls: [
      {
        id: 'uygulama',
        type: 'select',
        label: 'Uygulama',
        default: 'kapi',
        options: [
          { value: 'kapi', label: 'Fotosel Kapı' },
          { value: 'gunes', label: 'Güneş Paneli' },
          { value: 'lamba', label: 'Sokak Lambası' }
        ]
      },
      { id: 'isikSiddeti', label: 'Işık Şiddeti', min: 0, max: 100, step: 5, default: 80, unit: '%' },
      { id: 'lambdaNm', label: 'Dalga Boyu', min: 280, max: 1200, step: 10, default: 540, unit: 'nm' },
      { id: 'engelKonum', label: 'Engel Konumu', min: -2.6, max: 2.6, step: 0.1, default: 1.8, unit: 'm', visibleWhen: (st) => st.uygulama === 'kapi' }
    ],
    presets: [
      { label: 'Kapı: Işın Açık', values: { uygulama: 'kapi', isikSiddeti: 85, lambdaNm: 650, engelKonum: 1.8 } },
      { label: 'Kapı: Işın Kesildi', values: { uygulama: 'kapi', isikSiddeti: 85, lambdaNm: 650, engelKonum: 0.0 } },
      { label: 'Güneş Paneli', values: { uygulama: 'gunes', isikSiddeti: 95, lambdaNm: 520, engelKonum: 1.8 } },
      { label: 'Sokak Lambası', values: { uygulama: 'lamba', isikSiddeti: 20, lambdaNm: 560, engelKonum: 1.8 } }
    ],
    probe: {
      question: 'Otomatik fotoselli bir sokak aydınlatması gündüz kapalı kalıp hava karardığında kendiliğinden yanmaktadır. Bu sistemde ışık şiddeti eşik değerin altına düştüğünde ne olur?',
      options: [
        'Sokak lambası doğrudan güneş ışığından elektrik üretmeye başlar.',
        'Işık hızı azaldığı için lamba ısınarak yanar.',
        'Sensör akımı artar ve lamba devresini keser.',
        'Fotoelektrik akım azalır ve röle lambayı yakar.'
      ],
      correct: 3,
      explanation: 'Ortam aydınlığı düştüğünde fotosel akımı azalır. Röle güç devresindeki kontağı kapatır ve lamba yanar.'
    },
    _computeApp(state) {
      const rayColor = state.lambdaNm < 380 ? '#a855f7' : (state.lambdaNm > 750 ? '#ef4444' : wavelengthToColor(state.lambdaNm));
      const ePhoton = CONST.hc_eVnm / state.lambdaNm;
      const wavelength = state.lambdaNm;
      const spectralEff = wavelength < 1100 ? clamp((wavelength - 240) / 300, 0, 1)
        * clamp((1100 - wavelength) / 190, 0, 1) : 0;

      if (state.uygulama === 'kapi') {
        const blocked = Math.abs(state.engelKonum) < 0.72;
        const currentMA = blocked ? 0 : state.isikSiddeti / 100 * 18 * spectralEff;
        const doorShouldOpen = currentMA < 2.7;
        return {
          mode: 'kapi',
          rayColor,
          ePhoton,
          blocked,
          doorShouldOpen,
          currentMA,
          powerMW: doorShouldOpen ? 45 : 4,
          status: doorShouldOpen ? 'Işın kesildi (Açık)' : 'Işın algılandı (Kapalı)'
        };
      }
      if (state.uygulama === 'gunes') {
        const currentMA = (state.isikSiddeti / 100) * 42.0 * spectralEff;
        const powerMW = currentMA * 5.2;
        return {
          mode: 'gunes',
          rayColor,
          ePhoton,
          blocked: false,
          doorShouldOpen: false,
          currentMA,
          powerMW,
          status: powerMW > 40 ? 'Verimli Enerji Üretimi' : powerMW > 2 ? 'Düşük Güç Üretimi' : 'Üretim Yok'
        };
      }
      // lamba
      const sensorMA = (state.isikSiddeti / 100) * 15.0 * spectralEff;
      const lampOn = sensorMA < 5.25;
      return {
        mode: 'lamba',
        rayColor,
        ePhoton,
        blocked: false,
        doorShouldOpen: false,
        currentMA: sensorMA,
        powerMW: lampOn ? 120 : 0,
        lampOn,
        status: lampOn ? 'Gece – Lamba Açık' : 'Gündüz – Lamba Kapalı'
      };
    },
    init(state) {
      state.doorOpen = Number(this._computeApp(state).doorShouldOpen);
      state.animPhase = 0;
    },
    onControlChange(state, _reason, playing) {
      if (!playing) state.doorOpen = Number(this._computeApp(state).doorShouldOpen);
    },
    update(state, dt) {
      const info = this._computeApp(state);
      const targetDoor = info.doorShouldOpen ? 1.0 : 0.0;
      if (!Number.isFinite(state.doorOpen)) state.doorOpen = targetDoor;
      state.doorOpen += (targetDoor - state.doorOpen) * Math.min(1, dt * 6);
      state.animPhase = (state.animPhase + dt * 2.8) % (Math.PI * 200);
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const info = this._computeApp(state);

      // Grounded laboratory application bench
      lab.drawLabBench(-2.65, -5.8, 5.8, { thickness: 0.34, ticks: false, material: 'steel' });

      if (info.mode === 'kapi') {
        // Automatic Photocell Sliding Glass Door Assembly
        const benchY = -2.65;
        const beamY = -1.15;
        lab.drawCircuitPanel(-4.21, 2.53, 4.21, benchY);
        // Fixed side pockets and rails house both moving glass leaves.
        for (const x of [-3.04, 3.04]) {
          lab.drawBlock(x, -0.20, 1.44, 4.49, { color: '#a2bdc3' });
        }
        for (const x of [-3.89, 3.89]) {
          lab.drawBlock(x, -0.19, 0.18, 4.85, { color: '#294954' });
        }
        lab.drawBlock(0, 2.24, 7.91, 0.42, { color: '#263e4a' });
        lab.drawBlock(0, benchY + 0.07, 7.91, 0.14, { color: '#456371' });

        ctx.save();
        const ledP = lab.toScreen(0, 2.23);
        ctx.fillStyle = info.doorShouldOpen ? '#58dbaa' : '#fa845d';
        ctx.beginPath();
        ctx.arc(ledP.x, ledP.y, clamp(lab.scale * 0.068, 2.5, 6), 0, Math.PI * 2);
        ctx.fill();

        // Two sliding glass door panels
        const openShift = clamp(state.doorOpen || 0, 0, 1) * 1.45;
        const drawLeaf = (x1, x2) => {
          const p1 = lab.toScreen(x1, 2.05);
          const p2 = lab.toScreen(x2, -2.62);
          ctx.fillStyle = lab.isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 165, 233, 0.22)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
          ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
          for(const x of [p1.x,p2.x])studioArt.metal(ctx,x-2,p1.y,4,p2.y-p1.y);
          for(const y of [p1.y,p2.y-5])studioArt.metal(ctx,p1.x,y,p2.x-p1.x,5);
        };
        drawLeaf(-2.35 - openShift, -0.02 - openShift);
        drawLeaf(0.02 + openShift, 2.35 + openShift);
        ctx.restore();

        // Optical emitter on left post (-3.4) & photocell receiver on right post (+3.4)
        lab.drawBlock(-3.41, (beamY + benchY) / 2, 0.13, beamY - benchY, { color: '#38535e' });
        lab.drawBlock(3.55, (beamY + benchY) / 2, 0.13, beamY - benchY, { color: '#38535e' });
        const emitP = lab.toScreen(-3.62, beamY);
        const emitSprite = drawSimSprite(ctx, 'laser_emitter', emitP.x, emitP.y, 52, {
          maxH: 22,
          shadow: true,
          shadowBlur: 6,
          shadowOffsetY: 2
        });
        if (!emitSprite) {
          lab.drawLaserHousing(-3.50, beamY, 0, info.rayColor, clamp(lab.scale * 0.024, 0.45, 1));
        }

        const recP = lab.toScreen(3.55, beamY);
        const recSprite = drawSimSprite(ctx, 'optical_receiver', recP.x + 6, recP.y, 36, {
          maxH: 36,
          shadow: true,
          shadowBlur: 6,
          shadowOffsetY: 2
        });
        if (!recSprite) {
          ctx.save();
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = !info.doorShouldOpen ? PALETTE.emerald : PALETTE.red;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(recP.x - 10, recP.y - 16, 20, 32, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Laser beam stops at pedestrian barrier if blocked!
        const endX = info.blocked ? state.engelKonum - 0.38 : 3.42;
        if (state.isikSiddeti > 0 && endX > -3.4) {
          lab.drawLightRay(-3.45, beamY, endX, beamY, { color: info.rayColor });
          const span = endX - (-3.45);
          ctx.save();
          ctx.fillStyle = info.rayColor;
          for (let k = 0; k < 5; k++) {
            const u = (((state.animPhase || 0) * 0.22 + k / 5) % 1 + 1) % 1;
            const pp = lab.toScreen(-3.45 + span * u, beamY);
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(pp.x, pp.y, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Draggable pedestrian/barrier
        const bx = state.engelKonum;
        const barrierTop = beamY + (0.72 - Math.abs(bx)) * 0.42;
        const by = (barrierTop + benchY) * 0.5;
        const pWalk = lab.toScreen(bx, benchY);
        const walkH = Math.max(54, (barrierTop - benchY) * lab.scale * 1.18);
        const walkSprite = drawSimSprite(ctx, 'walker', pWalk.x, pWalk.y + 1, 0, {
          targetH: walkH,
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 8,
          shadowOffsetY: 3
        });
        if (!walkSprite) {
          lab.drawBlock(bx, by, 0.76, barrierTop - benchY, {
            color: info.blocked ? PALETTE.amber : PALETTE.slate,
            label: 'Engel'
          });
        }
        lab.registerHandle('pedestrian_drag', bx, by, (wx) => {
          state.engelKonum = clamp(Math.round(wx * 10) / 10, -2.6, 2.6);
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Sürükle (Işını Kes)' });

        // Sensor signal cable connecting right photocell receiver (3.55, -1.15) cleanly into Fotosel ammeter (4.83, 0.9)
        ctx.save();
        const pRecOut = lab.toScreen(3.68, beamY);
        const pCabCorner = lab.toScreen(4.83, beamY);
        const pGaugeBot = lab.toScreen(4.83, 0.9 - 0.72);
        ctx.strokeStyle = !info.doorShouldOpen ? PALETTE.emerald : PALETTE.slate;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pRecOut.x, pRecOut.y);
        ctx.lineTo(pCabCorner.x, pCabCorner.y);
        ctx.lineTo(pGaugeBot.x, pGaugeBot.y);
        ctx.stroke();
        ctx.restore();

        lab.drawAnalogGauge(4.83, 0.9, 0.72, info.currentMA, 20, 'Fotosel', 'mA', PALETTE.emerald, false);
        lab.queueLabel(info.doorShouldOpen ? 'Açma komutu' : 'Kapama komutu', 0, 2.90, { color: info.doorShouldOpen ? PALETTE.emerald : PALETTE.cyan });
      } else if (info.mode === 'gunes') {
        // Photovoltaic Solar Panel Array + Overhead Tunable Light Source
        const sunX = -2.8;
        const sunY = 1.6 + (state.isikSiddeti / 100) * 1.1;
        const sunP = lab.toScreen(sunX, sunY);
        const sunR = 18 + (state.isikSiddeti / 100) * 14;

        ctx.save();
        const sGlow = ctx.createRadialGradient(sunP.x, sunP.y, 4, sunP.x, sunP.y, sunR * 2.4);
        sGlow.addColorStop(0, '#ffffff');
        sGlow.addColorStop(0.35, info.rayColor);
        sGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sGlow;
        ctx.globalAlpha = 0.25 + (state.isikSiddeti / 100) * 0.75;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, sunR * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = info.rayColor;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, sunR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Direct vertical drag handle on light source to adjust intensity
        lab.registerHandle('sun_intensity', sunX, sunY, (_wx, wy) => {
          const pct = clamp(Math.round(((wy - 1.6) / 1.1) * 20) * 5, 0, 100);
          state.isikSiddeti = pct;
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Işık Şiddeti' });

        // Tilted Silicon PV Panel on anodized stand
        const pvX = 0.0;
        const pvY = -1.2;
        const pvP = lab.toScreen(pvX, pvY);
        const halfW = clamp(lab.scale * 2.05, 35, 122);
        const halfH = clamp(lab.scale * 0.49, 11, 28);
        ctx.save();
        // Stand post
        const pBase = lab.toScreen(pvX, -2.65);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pvP.x, pvP.y);
        ctx.lineTo(pBase.x, pBase.y);
        ctx.stroke();

        const pvSprite = drawSimSprite(ctx, 'solar_panel_array', pvP.x, pBase.y + 2, halfW * 2.18, {
          maxH: Math.max(72, pBase.y - pvP.y + halfH * 2.2),
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 10,
          shadowOffsetY: 4
        });
        if (!pvSprite) {
          ctx.translate(pvP.x, pvP.y);
          ctx.rotate(-0.38);
          const pvGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
          pvGrad.addColorStop(0, '#1e3a8a');
          pvGrad.addColorStop(0.5, '#1d4ed8');
          pvGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = pvGrad;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-halfW, -halfH, halfW * 2, halfH * 2, 4);
          ctx.fill();
          ctx.stroke();

          // Silicon wafer cell grid
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
          ctx.lineWidth = 1;
          for (let cell = -2; cell <= 2; cell++) {
            const gx = cell * halfW / 3;
            ctx.beginPath();
            ctx.moveTo(gx, -halfH + 2); ctx.lineTo(gx, halfH - 2);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(-halfW + 3, 0);
          ctx.lineTo(halfW - 3, 0);
          ctx.stroke();
        }
        ctx.restore();

        // Photon rays striking PV array
        if (state.isikSiddeti > 5) {
          const nRays = Math.max(2, Math.round(state.isikSiddeti / 22));
          for (let i = 0; i < nRays; i++) {
            const ox = (i - (nRays - 1) * 0.5) * 0.55;
            lab.drawLightRay(sunX + ox * 0.4, sunY - 0.3, pvX + ox, pvY + 0.25 + ox * 0.35, { color: info.rayColor });
          }
        }

        // Circuit wires connecting exact PV panel underside terminals to bulb socket binding posts
        const bright = clamp(info.powerMW / 180, 0, 1.1);
        const bulbX = 3.6;
        const bulbY = -1.65;
        const bulbR = 0.48;
        const sockY = bulbY - 1.42 * bulbR;
        const termL = { x: bulbX - 0.82 * bulbR, y: sockY };
        const termR = { x: bulbX + 0.82 * bulbR, y: sockY };
        const pvCos = Math.cos(0.38);
        const pvSin = Math.sin(0.38);
        const pvHWorld = halfH / lab.scale;
        const pvT1 = { x: pvX + 0.55 * pvCos + pvHWorld * pvSin, y: pvY + 0.55 * pvSin - pvHWorld * pvCos };
        const pvT2 = { x: pvX + 1.15 * pvCos + pvHWorld * pvSin, y: pvY + 1.15 * pvSin - pvHWorld * pvCos };

        // Draw wires behind the bulb socket
        lab.drawCord(pvT1.x, pvT1.y, pvT1.x, termL.y, c.metalLight);
        lab.drawCord(pvT1.x, termL.y, termL.x, termL.y, c.metalLight);
        lab.drawCord(pvT2.x, pvT2.y, pvT2.x, termR.y - 0.16, PALETTE.amber);
        lab.drawCord(pvT2.x, termR.y - 0.16, termR.x, termR.y - 0.16, PALETTE.amber);
        lab.drawCord(termR.x, termR.y - 0.16, termR.x, termR.y, PALETTE.amber);

        lab.drawCircuitTerminal(pvT1.x, pvT1.y, c.metalLight);
        lab.drawCircuitTerminal(pvT2.x, pvT2.y, PALETTE.amber);
        lab.drawAnalogGauge(4.2, 0.9, 0.84, info.powerMW, 220, 'Güç', 'mW', PALETTE.emerald, false);
        lab.drawIncandescentBulb(bulbX, bulbY, bulbR, bright, { label: 'Yük Lambası' });
        lab.queueLabel(info.status, 0.2, 2.65, { color: PALETTE.emerald });
      } else {
        // Smart Streetlamp Mode (LDR / Photocell Relay)
        const sunX = -3.6;
        const sunY = 0.6 + (state.isikSiddeti / 100) * 2.1;
        const sunP = lab.toScreen(sunX, sunY);
        const skyAlpha = clamp(state.isikSiddeti / 100, 0.05, 1.0);

        ctx.save();
        // Ambient twilight/daylight sky backdrop box
        const skyTL = lab.toScreen(-5.4, 2.85);
        const skyBR = lab.toScreen(5.4, -2.65);
        ctx.fillStyle = lab.isDark
          ? `rgba(14, 165, 233, ${skyAlpha * 0.20})`
          : `rgba(56, 189, 248, ${skyAlpha * 0.28})`;
        ctx.fillRect(skyTL.x, skyTL.y, skyBR.x - skyTL.x, skyBR.y - skyTL.y);

        // Sun / Moon indicator orb
        const orbGrad = ctx.createRadialGradient(sunP.x, sunP.y, 2, sunP.x, sunP.y, 26);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.45, info.lampOn ? '#94a3b8' : '#fbbf24');
        orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.registerHandle('daylight_drag', sunX, sunY, (_wx, wy) => {
          const pct = clamp(Math.round(((wy - 0.6) / 2.1) * 20) * 5, 0, 100);
          state.isikSiddeti = pct;
          if (state.syncUI) state.syncUI();
        }, { radius: 22, color: PALETTE.amber, hint: 'Ortam Aydınlığı' });

        // Streetlamp steel pole & overhanging LED luminaire
        const poleBase = lab.toScreen(1.4, -2.65);
        const poleTop = lab.toScreen(1.4, 2.15);
        const armTip = lab.toScreen(0.15, 2.15);
        studioArt.landscape(ctx,0,0,lab.width,poleBase.y,Number(state.isikSiddeti)<40,.32);
        studioArt.surface(ctx,'asphalt',0,poleBase.y,lab.width,18,.45);
        ctx.save();
        studioArt.luminaire(ctx,poleBase,poleTop,armTip,info.lampOn);
        studioArt.knurl(ctx,poleBase.x-11,poleBase.y-5,22,7);
        studioArt.metal(ctx,poleBase.x-15,poleBase.y,30,5);
        for(const d of [-1,1])studioArt.collar(ctx,poleBase.x+d*10,poleBase.y+2,2.8,4);
      // Photocell sensor dome on top of lamp housing
        ctx.fillStyle = info.lampOn ? PALETTE.cyan : PALETTE.amber;
        ctx.beginPath();
        ctx.arc(armTip.x + 12, armTip.y - 8, 6, Math.PI, 0);
        ctx.fill();

        // Glowing warm LED streetlamp cone when ambient light < 35%
        if (info.lampOn) {
          const coneP = lab.toScreen(0.15, 2.02);
          const gFloorL = lab.toScreen(-1.3, -2.65);
          const gFloorR = lab.toScreen(1.6, -2.65);
          const lightCone = ctx.createLinearGradient(coneP.x, coneP.y, coneP.x, gFloorL.y);
          lightCone.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
          lightCone.addColorStop(1, 'rgba(253, 224, 71, 0.05)');
          ctx.fillStyle = lightCone;
          ctx.beginPath();
          ctx.moveTo(coneP.x - 10, coneP.y);
          ctx.lineTo(coneP.x + 10, coneP.y);
          ctx.lineTo(gFloorR.x, gFloorR.y);
          ctx.lineTo(gFloorL.x, gFloorL.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        if(info.lampOn)studioArt.pool(ctx,armTip.x,armTip.y+6,39,19,'#ffe9ab',.78);
        lab.drawAnalogGauge(4.2, 0.65, 0.78, info.currentMA, 16, 'Fotosel', 'mA', PALETTE.cyan, false);
        lab.queueLabel(info.status, 0, 2.68, { color: info.lampOn ? PALETTE.amber : PALETTE.emerald });
      }
    },
    measure(state) {
      const info = this._computeApp(state);
      const peakPower = 220;

      return {
        metrics: [
          { label: 'Sistem Durumu', value: info.status, unit: '' },
          { label: 'Fotosel Akımı', value: fmt(info.currentMA, 2), unit: 'mA' },
          { label: info.mode === 'gunes' ? 'Üretilen Güç' : 'Tüketilen Güç', value: fmt(info.powerMW, 1), unit: 'mW' },
          { label: 'Foton Enerjisi', value: fmt(info.ePhoton, 2), unit: 'eV' }
        ],
        headers: ['Uygulama', 'Işık Şiddeti (%)', 'Dalga Boyu (nm)', 'Fotosel Akımı (mA)', 'Güç (mW)'],
        row: [
          state.uygulama === 'kapi' ? 'Fotosel Kapı' : (state.uygulama === 'gunes' ? 'Güneş Paneli' : 'Akıllı Lamba'),
          fmt(state.isikSiddeti, 0),
          fmt(state.lambdaNm, 0),
          fmt(info.currentMA, 2),
          fmt(info.powerMW, 1)
        ],
        plot: {
          title: ({ kapi: 'Kapı Algılayıcısı · Fotosel Akımı', gunes: 'Güneş Paneli · Üretilen Güç', lamba: 'Sokak Lambası · Fotosel Akımı' })[info.mode],
          xLabel: 'Işık Şiddeti (%)',
          yLabel: info.mode === 'gunes' ? 'Güç (mW)' : 'Akım (mA)',
          xMin: 0,
          xMax: 100,
          yMin: 0,
          yMax: info.mode === 'gunes' ? peakPower : 22,
          color: info.mode === 'gunes' ? PALETTE.emerald : PALETTE.cyan,
          curveFn: (pct) => {
            const tmp = { ...state, isikSiddeti: pct };
            const res = this._computeApp(tmp);
            return info.mode === 'gunes' ? res.powerMW : res.currentMA;
          },
          point: {
            x: state.isikSiddeti,
            y: info.mode === 'gunes' ? info.powerMW : info.currentMA
          }
        }
      };
    }
  },

  ATOM_STRUCTURE_SIM
];
